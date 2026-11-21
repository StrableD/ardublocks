package backend

import (
	"context"
	"strings"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

// PlatformManagement adds platform management functions.

func (s *ArduinoService) ListPlatforms() ([]*rpc.PlatformSummary, error) {
	if err := s.ensureInit(); err != nil {
		return nil, err
	}

	resp, err := s.srv.PlatformSearch(context.Background(), &rpc.PlatformSearchRequest{
		Instance: s.instance,
	})
	if err != nil {
		return nil, err
	}

	return resp.SearchOutput, nil
}

type dummyPlatformInstallServer struct {
	rpc.ArduinoCoreService_PlatformInstallServer
}

func (dummyPlatformInstallServer) Send(*rpc.PlatformInstallResponse) error { return nil }
func (dummyPlatformInstallServer) Context() context.Context                { return context.Background() }

func (s *ArduinoService) InstallPlatform(platformID string) error {
	if err := s.ensureInit(); err != nil {
		return err
	}

	parts := strings.Split(platformID, ":")
	pkg := parts[0]
	arch := ""
	if len(parts) > 1 {
		arch = parts[1]
	}

	err := s.srv.PlatformInstall(&rpc.PlatformInstallRequest{
		Instance:        s.instance,
		PlatformPackage: pkg,
		Architecture:    arch,
	}, dummyPlatformInstallServer{})
	if err != nil && strings.Contains(err.Error(), "not found") {
		if updateErr := s.srv.UpdateIndex(&rpc.UpdateIndexRequest{Instance: s.instance}, dummyUpdateIndexServer{}); updateErr == nil {
			err = s.srv.PlatformInstall(&rpc.PlatformInstallRequest{
				Instance:        s.instance,
				PlatformPackage: pkg,
				Architecture:    arch,
			}, dummyPlatformInstallServer{})
		}
	}
	return err
}

type dummyPlatformUninstallServer struct {
	rpc.ArduinoCoreService_PlatformUninstallServer
}

func (dummyPlatformUninstallServer) Send(*rpc.PlatformUninstallResponse) error { return nil }
func (dummyPlatformUninstallServer) Context() context.Context                  { return context.Background() }

func (s *ArduinoService) UninstallPlatform(platformID string) error {
	if err := s.ensureInit(); err != nil {
		return err
	}

	parts := strings.Split(platformID, ":")
	pkg := parts[0]
	arch := ""
	if len(parts) > 1 {
		arch = parts[1]
	}

	err := s.srv.PlatformUninstall(&rpc.PlatformUninstallRequest{
		Instance:        s.instance,
		PlatformPackage: pkg,
		Architecture:    arch,
	}, dummyPlatformUninstallServer{})
	return err
}

type dummyPlatformUpgradeServer struct {
	rpc.ArduinoCoreService_PlatformUpgradeServer
}

func (dummyPlatformUpgradeServer) Send(*rpc.PlatformUpgradeResponse) error { return nil }
func (dummyPlatformUpgradeServer) Context() context.Context                { return context.Background() }

func (s *ArduinoService) UpgradeAllPlatforms() error {
	if err := s.ensureInit(); err != nil {
		return err
	}

	resp, err := s.srv.PlatformSearch(context.Background(), &rpc.PlatformSearchRequest{
		Instance: s.instance,
	})
	if err != nil {
		return err
	}

	for _, p := range resp.SearchOutput {
		if p.InstalledVersion != p.LatestVersion && p.LatestVersion != "" {
			parts := strings.Split(p.Metadata.Id, ":")
			pkg := parts[0]
			arch := ""
			if len(parts) > 1 {
				arch = parts[1]
			}
			err := s.srv.PlatformUpgrade(&rpc.PlatformUpgradeRequest{
				Instance:        s.instance,
				PlatformPackage: pkg,
				Architecture:    arch,
			}, dummyPlatformUpgradeServer{})
			if err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *ArduinoService) ArePlatformsUpgradable() (bool, error) {
	if err := s.ensureInit(); err != nil {
		return false, err
	}

	resp, err := s.srv.PlatformSearch(context.Background(), &rpc.PlatformSearchRequest{
		Instance: s.instance,
	})
	if err != nil {
		return false, err
	}

	// Just a mock implementation similar to node grpc client
	for _, p := range resp.SearchOutput {
		if p.InstalledVersion != p.LatestVersion && p.LatestVersion != "" {
			return true, nil
		}
	}
	return false, nil
}
