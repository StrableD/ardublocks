package backend

import (
	"context"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

func (s *ArduinoService) ListLibraries() ([]*rpc.Library, error) {
	if s.instance == nil {
		if err := s.Init(); err != nil {
			return nil, err
		}
	}

	resp, err := s.srv.LibraryList(context.Background(), &rpc.LibraryListRequest{
		Instance: s.instance,
	})
	if err != nil {
		return nil, err
	}

	libs := make([]*rpc.Library, 0)
	for _, l := range resp.InstalledLibraries {
		if l.Library != nil {
			libs = append(libs, l.Library)
		}
	}
	return libs, nil
}

type dummyLibraryInstallServer struct {
	rpc.ArduinoCoreService_LibraryInstallServer
}

func (dummyLibraryInstallServer) Send(*rpc.LibraryInstallResponse) error { return nil }
func (dummyLibraryInstallServer) Context() context.Context             { return context.Background() }

func (s *ArduinoService) InstallLibrary(libraryId string, version string) error {
	if s.instance == nil {
		if err := s.Init(); err != nil {
			return err
		}
	}

	return s.srv.LibraryInstall(&rpc.LibraryInstallRequest{
		Instance: s.instance,
		Name:     libraryId,
		Version:  version,
	}, dummyLibraryInstallServer{})
}

type dummyLibraryUninstallServer struct {
	rpc.ArduinoCoreService_LibraryUninstallServer
}

func (dummyLibraryUninstallServer) Send(*rpc.LibraryUninstallResponse) error { return nil }
func (dummyLibraryUninstallServer) Context() context.Context                 { return context.Background() }

func (s *ArduinoService) UninstallLibrary(libraryId string) error {
	if s.instance == nil {
		if err := s.Init(); err != nil {
			return err
		}
	}

	return s.srv.LibraryUninstall(&rpc.LibraryUninstallRequest{
		Instance: s.instance,
		Name:     libraryId,
	}, dummyLibraryUninstallServer{})
}

func (s *ArduinoService) AreLibrariesUpgradable() (bool, error) {
	if s.instance == nil {
		if err := s.Init(); err != nil {
			return false, err
		}
	}

	resp, err := s.srv.LibraryList(context.Background(), &rpc.LibraryListRequest{
		Instance:  s.instance,
		Updatable: true,
		All:       true,
	})
	if err != nil {
		return false, err
	}

	return len(resp.InstalledLibraries) > 0, nil
}

type dummyLibraryUpgradeAllServer struct {
	rpc.ArduinoCoreService_LibraryUpgradeAllServer
}

func (dummyLibraryUpgradeAllServer) Send(*rpc.LibraryUpgradeAllResponse) error { return nil }
func (dummyLibraryUpgradeAllServer) Context() context.Context                  { return context.Background() }

func (s *ArduinoService) UpgradeAllLibraries() error {
	if s.instance == nil {
		if err := s.Init(); err != nil {
			return err
		}
	}

	return s.srv.LibraryUpgradeAll(&rpc.LibraryUpgradeAllRequest{
		Instance: s.instance,
	}, dummyLibraryUpgradeAllServer{})
}
