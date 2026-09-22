const mockCreateLogger = vi.fn();
const mockConsoleTransport = vi.fn();
const mockFileTransport = vi.fn();
const mockCombine = vi.fn();
const mockTimestamp = vi.fn();
const mockErrors = vi.fn();
const mockJson = vi.fn();
const mockColorize = vi.fn();
const mockCli = vi.fn();
const mockPrintf = vi.fn();

vi.mock('winston', () => {
    const winstonMock = {
        createLogger: mockCreateLogger,
        format: {
            combine: mockCombine,
            timestamp: mockTimestamp,
            errors: mockErrors,
            json: mockJson,
            colorize: mockColorize,
            cli: mockCli,
            printf: mockPrintf
        },
        transports: {
            Console: mockConsoleTransport,
            File: mockFileTransport
        }
    };

    return {
        __esModule: true,
        default: winstonMock
    };
});

describe('logger configuration', () => {
    const originalNodeEnv = process.env.NODE_ENV;

    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();

        mockCombine.mockImplementation((...args: unknown[]) => args);
        mockTimestamp.mockImplementation((opts: unknown) => opts);
        mockErrors.mockImplementation((opts: unknown) => opts);
        mockJson.mockImplementation(() => 'json-format');
        mockColorize.mockImplementation(() => 'colorized');
        mockCli.mockImplementation(() => 'cli-format');
        mockPrintf.mockImplementation((formatter: unknown) => formatter);
        mockConsoleTransport.mockImplementation(function(this: any, opts: unknown) { this.type = 'console'; this.opts = opts; return this; });
        mockFileTransport.mockImplementation(function(this: any, opts: unknown) { this.type = 'file'; this.opts = opts; return this; });
        mockCreateLogger.mockReturnValue({
            child: vi.fn().mockReturnThis()
        });
    });

    afterEach(() => {
        process.env.NODE_ENV = originalNodeEnv;
    });

    test('uses debug level and Console transport outside production', async () => {
        process.env.NODE_ENV = 'development';

        await import('@src/features/logging/backend');

        const loggerConfig = mockCreateLogger.mock.calls[0][0];
        expect(loggerConfig.level).toBe('debug');
        expect(mockConsoleTransport).toHaveBeenCalledTimes(1);
        expect(mockFileTransport).not.toHaveBeenCalled();
    });

    test('uses info level and File transports in production', async () => {
        process.env.NODE_ENV = 'production';

        await import('@src/features/logging/backend');

        const loggerConfig = mockCreateLogger.mock.calls[0][0];
        expect(loggerConfig.level).toBe('info');
        expect(mockConsoleTransport).not.toHaveBeenCalled();
        expect(mockFileTransport).toHaveBeenCalledTimes(2);
        expect(mockFileTransport).toHaveBeenCalledWith(expect.objectContaining({ filename: 'error.log', dirname: 'logs', level: 'error' }));
        expect(mockFileTransport).toHaveBeenCalledWith(expect.objectContaining({ filename: 'combined.log', dirname: 'logs' }));
    });
});
