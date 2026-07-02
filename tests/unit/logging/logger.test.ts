const mockCreateLogger = jest.fn();
const mockConsoleTransport = jest.fn();
const mockFileTransport = jest.fn();
const mockCombine = jest.fn();
const mockTimestamp = jest.fn();
const mockErrors = jest.fn();
const mockJson = jest.fn();
const mockColorize = jest.fn();
const mockCli = jest.fn();
const mockPrintf = jest.fn();

jest.mock('winston', () => {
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
        jest.resetModules();
        jest.clearAllMocks();

        mockCombine.mockImplementation((...args: unknown[]) => args);
        mockTimestamp.mockImplementation((opts: unknown) => opts);
        mockErrors.mockImplementation((opts: unknown) => opts);
        mockJson.mockImplementation(() => 'json-format');
        mockColorize.mockImplementation(() => 'colorized');
        mockCli.mockImplementation(() => 'cli-format');
        mockPrintf.mockImplementation((formatter: unknown) => formatter);
        mockConsoleTransport.mockImplementation((opts: unknown) => ({ type: 'console', opts }));
        mockFileTransport.mockImplementation((opts: unknown) => ({ type: 'file', opts }));
        mockCreateLogger.mockReturnValue({
            child: jest.fn().mockReturnThis()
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
