import { ProjectManager } from '@/main/managers/ProjectManager';
import { ProjectData } from '@/shared/types';
import * as fs from 'fs/promises';
import * as path from 'path';

// Mock filesystem operations
jest.mock('fs/promises');
jest.mock('path');

const mockFs = fs as jest.Mocked<typeof fs>;
const mockPath = path as jest.Mocked<typeof path>;

describe('ProjectManager', () => {
  let projectManager: ProjectManager;
  const testProjectsDir = '/test/projects';

  beforeEach(() => {
    jest.clearAllMocks();
    projectManager = new ProjectManager(testProjectsDir);
    
    // Mock path operations
    mockPath.join.mockImplementation((...segments) => segments.join('/'));
    mockPath.basename.mockImplementation((p, ext) => {
      const base = p.split('/').pop() || '';
      return ext ? base.replace(new RegExp(`\\${ext}$`), '') : base;
    });
    mockPath.extname.mockImplementation((p) => {
      const match = p.match(/\.[^.]*$/);
      return match ? match[0] : '';
    });
  });

  describe('Project Creation', () => {
    test('should create a new project', async () => {
      const projectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.writeFile.mockResolvedValue();
      mockFs.mkdir.mockResolvedValue(undefined);

      const result = await projectManager.createProject(projectData);
      
      expect(result.success).toBe(true);
      expect(mockFs.mkdir).toHaveBeenCalled();
      expect(mockFs.writeFile).toHaveBeenCalled();
    });

    test('should handle creation errors', async () => {
      const projectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.writeFile.mockRejectedValue(new Error('Write failed'));

      const result = await projectManager.createProject(projectData);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Write failed');
    });

    test('should sanitize project names', async () => {
      const projectData: ProjectData = {
        name: 'Test<>:"/\\|?*Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.writeFile.mockResolvedValue();
      mockFs.mkdir.mockResolvedValue(undefined);

      await projectManager.createProject(projectData);
      
      // Check that the file path was sanitized
      const writeCall = mockFs.writeFile.mock.calls[0];
      expect(writeCall[0]).toContain('Test________Project');
    });
  });

  describe('Project Loading', () => {
    test('should load existing project', async () => {
      const mockProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: '2023-01-01T00:00:00.000Z',
        lastModified: '2023-01-01T00:00:00.000Z',
        metadata: {}
      };

      mockFs.readFile.mockResolvedValue(JSON.stringify(mockProjectData));

      const result = await projectManager.loadProject('/path/to/project.abp');
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Test Project');
        expect(result.data.version).toBe('1.0.0');
      }
    });

    test('should handle invalid JSON', async () => {
      mockFs.readFile.mockResolvedValue('invalid json');

      const result = await projectManager.loadProject('/path/to/project.abp');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('JSON');
    });

    test('should handle missing files', async () => {
      mockFs.readFile.mockRejectedValue(new Error('ENOENT: no such file'));

      const result = await projectManager.loadProject('/nonexistent.abp');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('ENOENT');
    });

    test('should validate project structure', async () => {
      const invalidProjectData = {
        // Missing required fields
        blocks: '<xml></xml>'
      };

      mockFs.readFile.mockResolvedValue(JSON.stringify(invalidProjectData));

      const result = await projectManager.loadProject('/path/to/invalid.abp');
      
      expect(result.success).toBe(false);
    });
  });

  describe('Project Saving', () => {
    test('should save project to existing file', async () => {
      const projectData: ProjectData = {
        name: 'Updated Project',
        version: '1.1.0',
        blocks: '<xml><block></block></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.writeFile.mockResolvedValue();

      const result = await projectManager.saveProject('/path/to/project.abp', projectData);
      
      expect(result.success).toBe(true);
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        '/path/to/project.abp',
        expect.stringContaining('Updated Project'),
        'utf8'
      );
    });

    test('should update lastModified on save', async () => {
      const projectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date('2023-01-01'),
        lastModified: new Date('2023-01-01'),
        metadata: {}
      };

      mockFs.writeFile.mockResolvedValue();
      const beforeSave = Date.now();

      await projectManager.saveProject('/path/to/project.abp', projectData);
      
      const writeCall = mockFs.writeFile.mock.calls[0];
      const savedData = JSON.parse(writeCall[1] as string);
      const savedTime = new Date(savedData.lastModified).getTime();
      
      expect(savedTime).toBeGreaterThanOrEqual(beforeSave);
    });

    test('should handle save errors', async () => {
      const projectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.writeFile.mockRejectedValue(new Error('Permission denied'));

      const result = await projectManager.saveProject('/readonly/project.abp', projectData);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Permission denied');
    });
  });

  describe('Project Listing', () => {
    test('should list all projects in directory', async () => {
      const mockFiles = ['project1.abp', 'project2.abp', 'readme.txt', 'project3.abp'];
      mockFs.readdir.mockResolvedValue(mockFiles as any);

      const projects = await projectManager.listProjects();
      
      expect(projects).toHaveLength(3); // Only .abp files
      expect(projects).toEqual(['project1.abp', 'project2.abp', 'project3.abp']);
    });

    test('should handle empty directory', async () => {
      mockFs.readdir.mockResolvedValue([]);

      const projects = await projectManager.listProjects();
      
      expect(projects).toEqual([]);
    });

    test('should handle directory read errors', async () => {
      mockFs.readdir.mockRejectedValue(new Error('Directory not found'));

      await expect(projectManager.listProjects()).rejects.toThrow('Directory not found');
    });
  });

  describe('Project Deletion', () => {
    test('should delete project file', async () => {
      mockFs.unlink.mockResolvedValue();

      const result = await projectManager.deleteProject('/path/to/project.abp');
      
      expect(result.success).toBe(true);
      expect(mockFs.unlink).toHaveBeenCalledWith('/path/to/project.abp');
    });

    test('should handle deletion errors', async () => {
      mockFs.unlink.mockRejectedValue(new Error('File in use'));

      const result = await projectManager.deleteProject('/path/to/locked.abp');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('File in use');
    });

    test('should handle deletion of non-existent file', async () => {
      mockFs.unlink.mockRejectedValue(new Error('ENOENT: no such file'));

      const result = await projectManager.deleteProject('/path/to/missing.abp');
      
      expect(result.success).toBe(false);
    });
  });

  describe('Project Duplication', () => {
    test('should duplicate existing project', async () => {
      const originalProject: ProjectData = {
        name: 'Original Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.readFile.mockResolvedValue(JSON.stringify(originalProject));
      mockFs.writeFile.mockResolvedValue();

      const result = await projectManager.duplicateProject('/path/to/original.abp');
      
      expect(result.success).toBe(true);
      expect(mockFs.writeFile).toHaveBeenCalled();
      
      const writeCall = mockFs.writeFile.mock.calls[0];
      const duplicatedData = JSON.parse(writeCall[1] as string);
      expect(duplicatedData.name).toContain('Copy');
    });

    test('should handle duplication errors', async () => {
      mockFs.readFile.mockRejectedValue(new Error('Original file not found'));

      const result = await projectManager.duplicateProject('/path/to/missing.abp');
      
      expect(result.success).toBe(false);
    });
  });

  describe('Project Validation', () => {
    test('should validate required fields', () => {
      const validProject: ProjectData = {
        name: 'Valid Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      expect(() => projectManager['validateProject'](validProject)).not.toThrow();
    });

    test('should reject projects with missing name', () => {
      const invalidProject = {
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      } as ProjectData;

      expect(() => projectManager['validateProject'](invalidProject)).toThrow();
    });

    test('should reject projects with invalid version', () => {
      const invalidProject: ProjectData = {
        name: 'Test Project',
        version: '', // Invalid empty version
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      expect(() => projectManager['validateProject'](invalidProject)).toThrow();
    });

    test('should reject projects with malformed blocks', () => {
      const invalidProject: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: 'not xml',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      expect(() => projectManager['validateProject'](invalidProject)).toThrow();
    });
  });

  describe('Backup and Recovery', () => {
    test('should create backup before overwriting', async () => {
      const projectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.access.mockResolvedValue(); // File exists
      mockFs.copyFile.mockResolvedValue();
      mockFs.writeFile.mockResolvedValue();

      await projectManager.saveProject('/path/to/existing.abp', projectData, true);
      
      expect(mockFs.copyFile).toHaveBeenCalled();
    });

    test('should restore from backup on write failure', async () => {
      const projectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.access.mockResolvedValue(); // File exists
      mockFs.copyFile.mockResolvedValue(); // Backup succeeds
      mockFs.writeFile.mockRejectedValue(new Error('Write failed')); // Write fails
      mockFs.copyFile.mockResolvedValueOnce(); // Restore backup

      const result = await projectManager.saveProject('/path/to/existing.abp', projectData, true);
      
      expect(result.success).toBe(false);
      expect(mockFs.copyFile).toHaveBeenCalledTimes(2); // Backup + restore
    });
  });

  describe('File System Operations', () => {
    test('should handle concurrent file operations', async () => {
      const projectData: ProjectData = {
        name: 'Test Project',
        version: '1.0.0',
        blocks: '<xml></xml>',
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.writeFile.mockResolvedValue();

      // Simulate concurrent saves
      const saves = Array.from({ length: 10 }, (_, i) => 
        projectManager.saveProject(`/path/to/project${i}.abp`, projectData)
      );

      const results = await Promise.all(saves);
      
      expect(results.every(r => r.success)).toBe(true);
    });

    test('should handle large project files', async () => {
      const largeProjectData: ProjectData = {
        name: 'Large Project',
        version: '1.0.0',
        blocks: '<xml>' + 'x'.repeat(1000000) + '</xml>', // 1MB of data
        createdAt: new Date(),
        lastModified: new Date(),
        metadata: {}
      };

      mockFs.writeFile.mockResolvedValue();

      const result = await projectManager.saveProject('/path/to/large.abp', largeProjectData);
      
      expect(result.success).toBe(true);
    });

    test('should handle file system errors gracefully', async () => {
      mockFs.readdir.mockRejectedValue(new Error('Disk full'));

      await expect(projectManager.listProjects()).rejects.toThrow('Disk full');
    });
  });
});
