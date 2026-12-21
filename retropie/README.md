# Retropie (class iMac, Arch)

ES-DE 3.5 + RetroArch cores + Dolphin. Logitech F710 = Player 1 everywhere,
DragonRise arcade sticks = Player 2.

Key fixes:
- RetroArch aspect_ratio_index=22 (core-provided; forced 16:9 stretched)
- Mupen64Plus-Next: ParaLLEl-RDP/RSP + per-core video_driver=vulkan
  (GLideN64/OpenGL glitched on nouveau; fixed Mario 64)
- Dolphin Vulkan/NVK; ignores first SIGTERM, test launches need timeout -k
- ES-DE GameCube/Wii needs stock %EMULATOR_DOLPHIN% token

Files: es_settings.xml, es_input.xml, RetroArch per-core config/ overrides.
