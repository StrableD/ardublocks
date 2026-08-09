/**
 * Block type names for the Wire (I2C) extension.
 */
export enum WireNames {
    BEGIN = 'wire_begin',
    REQUEST_FROM = 'wire_request_from',
    BEGIN_TRANSMISSION = 'wire_begin_transmission',
    END_TRANSMISSION = 'wire_end_transmission',
    WRITE = 'wire_write',
    AVAILABLE = 'wire_available',
    READ = 'wire_read'
}
