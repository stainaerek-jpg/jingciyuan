!macro customInstall
  ${if} $installMode == "CurrentUser"
    WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "$INSTDIR"
    WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" KeepShortcuts "true"
    WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" ShortcutName "${SHORTCUT_NAME}"

    WriteRegStr HKCU "${UNINSTALL_REGISTRY_KEY}" DisplayName "${UNINSTALL_DISPLAY_NAME}"
    StrCpy $0 "/currentuser"
    StrCpy $2 "$INSTDIR\${UNINSTALL_FILENAME}"
    WriteRegStr HKCU "${UNINSTALL_REGISTRY_KEY}" UninstallString '"$2" $0'
    WriteRegStr HKCU "${UNINSTALL_REGISTRY_KEY}" QuietUninstallString '"$2" $0 /S'
    WriteRegStr HKCU "${UNINSTALL_REGISTRY_KEY}" DisplayVersion "${VERSION}"
    WriteRegStr HKCU "${UNINSTALL_REGISTRY_KEY}" DisplayIcon "$appExe,0"
    WriteRegStr HKCU "${UNINSTALL_REGISTRY_KEY}" Publisher "${COMPANY_NAME}"
    WriteRegStr HKCU "${UNINSTALL_REGISTRY_KEY}" Comments "${APP_DESCRIPTION}"
    WriteRegDWORD HKCU "${UNINSTALL_REGISTRY_KEY}" NoModify 1
    WriteRegDWORD HKCU "${UNINSTALL_REGISTRY_KEY}" NoRepair 1
  ${endif}
!macroend
