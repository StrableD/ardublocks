!define INFO_PROJECTNAME "ardublocks"
!define INFO_COMPANYNAME "Ardublocks"
!define INFO_PRODUCTNAME "Ardublocks"
!define INFO_PRODUCTVERSION "1.0.0"
!define INFO_COPYRIGHT "© 2026, Ardublocks"

!include "MUI2.nsh"
!include "wails_tools.nsh"

Name "Ardublocks"
OutFile "..\..\..\bin\ardublocks-setup.exe"
InstallDir "$PROGRAMFILES64\Ardublocks"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_LANGUAGE "English"

Section "-CheckArchitecture"
  !insertmacro wails.checkArchitecture
SectionEnd

Section "Install"
  !insertmacro wails.setShellContext
  !insertmacro wails.webview2runtime

  SetOutPath "$INSTDIR"
  !insertmacro wails.files
  
  !insertmacro wails.writeUninstaller
  CreateShortcut "$SMPROGRAMS\Ardublocks.lnk" "$INSTDIR\${PRODUCT_EXECUTABLE}"
  CreateShortcut "$DESKTOP\Ardublocks.lnk" "$INSTDIR\${PRODUCT_EXECUTABLE}"
SectionEnd

Section "Uninstall"
  !insertmacro wails.setShellContext
  Delete "$INSTDIR\${PRODUCT_EXECUTABLE}"
  !insertmacro wails.deleteUninstaller
  Delete "$SMPROGRAMS\Ardublocks.lnk"
  Delete "$DESKTOP\Ardublocks.lnk"
  RMDir "$INSTDIR"
SectionEnd

