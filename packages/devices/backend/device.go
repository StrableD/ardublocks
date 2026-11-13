package backend

type PinType string

const (
	PinTypeDigital PinType = "digital"
	PinTypeAnalog  PinType = "analog"
	PinTypePwm     PinType = "pwm"
	PinTypeSpecial PinType = "special"
)

type DevicePin struct {
	PinId any       `json:"pinId"`
	Type  []PinType `json:"type"`
	Label *string   `json:"label,omitempty"`
}

type VendorInfo struct {
	VendorId  string `json:"vendorId"`
	ProductId string `json:"productId"`
}

type Device struct {
	Fqbn         string       `json:"fqbn"`
	Name         string       `json:"name"`
	Description  string       `json:"description"`
	Pins         []DevicePin  `json:"pins"`
	Capabilities []string     `json:"capabilities"`
	Manufacturer string       `json:"manufacturer"`
	Vendors      []VendorInfo `json:"vendors"`
}
