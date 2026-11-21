package backend

import (
	"context"

	rpc "github.com/arduino/arduino-cli/rpc/cc/arduino/cli/commands/v1"
)

// mockArduinoCoreServer is a test fake embedding UnimplementedArduinoCoreServiceServer
// allowing tests to mock individual RPC endpoints for deterministic error and edge case testing.
type mockArduinoCoreServer struct {
	rpc.UnimplementedArduinoCoreServiceServer

	createFunc            func(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error)
	versionFunc           func(ctx context.Context, req *rpc.VersionRequest) (*rpc.VersionResponse, error)
	boardListFunc         func(ctx context.Context, req *rpc.BoardListRequest) (*rpc.BoardListResponse, error)
	boardListAllFunc      func(ctx context.Context, req *rpc.BoardListAllRequest) (*rpc.BoardListAllResponse, error)
	compileFunc           func(req *rpc.CompileRequest, srv rpc.ArduinoCoreService_CompileServer) error
	uploadFunc            func(req *rpc.UploadRequest, srv rpc.ArduinoCoreService_UploadServer) error
	monitorFunc           func(stream rpc.ArduinoCoreService_MonitorServer) error
	libraryListFunc       func(ctx context.Context, req *rpc.LibraryListRequest) (*rpc.LibraryListResponse, error)
	libraryInstallFunc    func(req *rpc.LibraryInstallRequest, srv rpc.ArduinoCoreService_LibraryInstallServer) error
	libraryUninstallFunc  func(req *rpc.LibraryUninstallRequest, srv rpc.ArduinoCoreService_LibraryUninstallServer) error
	libraryUpgradeAllFunc func(req *rpc.LibraryUpgradeAllRequest, srv rpc.ArduinoCoreService_LibraryUpgradeAllServer) error
	platformSearchFunc    func(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error)
	platformInstallFunc   func(req *rpc.PlatformInstallRequest, srv rpc.ArduinoCoreService_PlatformInstallServer) error
	platformUninstallFunc func(req *rpc.PlatformUninstallRequest, srv rpc.ArduinoCoreService_PlatformUninstallServer) error
	platformUpgradeFunc   func(req *rpc.PlatformUpgradeRequest, srv rpc.ArduinoCoreService_PlatformUpgradeServer) error
	updateIndexFunc       func(req *rpc.UpdateIndexRequest, srv rpc.ArduinoCoreService_UpdateIndexServer) error
	initFunc              func(req *rpc.InitRequest, srv rpc.ArduinoCoreService_InitServer) error
}

func (m *mockArduinoCoreServer) Init(req *rpc.InitRequest, srv rpc.ArduinoCoreService_InitServer) error {
	if m.initFunc != nil {
		return m.initFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) UpdateIndex(req *rpc.UpdateIndexRequest, srv rpc.ArduinoCoreService_UpdateIndexServer) error {
	if m.updateIndexFunc != nil {
		return m.updateIndexFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) Create(ctx context.Context, req *rpc.CreateRequest) (*rpc.CreateResponse, error) {
	if m.createFunc != nil {
		return m.createFunc(ctx, req)
	}
	return &rpc.CreateResponse{
		Instance: &rpc.Instance{Id: 1},
	}, nil
}

func (m *mockArduinoCoreServer) Version(ctx context.Context, req *rpc.VersionRequest) (*rpc.VersionResponse, error) {
	if m.versionFunc != nil {
		return m.versionFunc(ctx, req)
	}
	return &rpc.VersionResponse{
		Version: "1.5.1-mock",
	}, nil
}

func (m *mockArduinoCoreServer) BoardList(ctx context.Context, req *rpc.BoardListRequest) (*rpc.BoardListResponse, error) {
	if m.boardListFunc != nil {
		return m.boardListFunc(ctx, req)
	}
	return &rpc.BoardListResponse{}, nil
}

func (m *mockArduinoCoreServer) BoardListAll(ctx context.Context, req *rpc.BoardListAllRequest) (*rpc.BoardListAllResponse, error) {
	if m.boardListAllFunc != nil {
		return m.boardListAllFunc(ctx, req)
	}
	return &rpc.BoardListAllResponse{}, nil
}

func (m *mockArduinoCoreServer) Compile(req *rpc.CompileRequest, srv rpc.ArduinoCoreService_CompileServer) error {
	if m.compileFunc != nil {
		return m.compileFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) Upload(req *rpc.UploadRequest, srv rpc.ArduinoCoreService_UploadServer) error {
	if m.uploadFunc != nil {
		return m.uploadFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) Monitor(stream rpc.ArduinoCoreService_MonitorServer) error {
	if m.monitorFunc != nil {
		return m.monitorFunc(stream)
	}
	return nil
}

func (m *mockArduinoCoreServer) LibraryList(ctx context.Context, req *rpc.LibraryListRequest) (*rpc.LibraryListResponse, error) {
	if m.libraryListFunc != nil {
		return m.libraryListFunc(ctx, req)
	}
	return &rpc.LibraryListResponse{}, nil
}

func (m *mockArduinoCoreServer) LibraryInstall(req *rpc.LibraryInstallRequest, srv rpc.ArduinoCoreService_LibraryInstallServer) error {
	if m.libraryInstallFunc != nil {
		return m.libraryInstallFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) LibraryUninstall(req *rpc.LibraryUninstallRequest, srv rpc.ArduinoCoreService_LibraryUninstallServer) error {
	if m.libraryUninstallFunc != nil {
		return m.libraryUninstallFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) LibraryUpgradeAll(req *rpc.LibraryUpgradeAllRequest, srv rpc.ArduinoCoreService_LibraryUpgradeAllServer) error {
	if m.libraryUpgradeAllFunc != nil {
		return m.libraryUpgradeAllFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) PlatformSearch(ctx context.Context, req *rpc.PlatformSearchRequest) (*rpc.PlatformSearchResponse, error) {
	if m.platformSearchFunc != nil {
		return m.platformSearchFunc(ctx, req)
	}
	return &rpc.PlatformSearchResponse{}, nil
}

func (m *mockArduinoCoreServer) PlatformInstall(req *rpc.PlatformInstallRequest, srv rpc.ArduinoCoreService_PlatformInstallServer) error {
	if m.platformInstallFunc != nil {
		return m.platformInstallFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) PlatformUninstall(req *rpc.PlatformUninstallRequest, srv rpc.ArduinoCoreService_PlatformUninstallServer) error {
	if m.platformUninstallFunc != nil {
		return m.platformUninstallFunc(req, srv)
	}
	return nil
}

func (m *mockArduinoCoreServer) PlatformUpgrade(req *rpc.PlatformUpgradeRequest, srv rpc.ArduinoCoreService_PlatformUpgradeServer) error {
	if m.platformUpgradeFunc != nil {
		return m.platformUpgradeFunc(req, srv)
	}
	return nil
}
