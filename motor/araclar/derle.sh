#!/bin/bash
# Motorun ve oynatıcının dağıtılacak programlarını üretir: motor/program/
#   motor/araclar/derle.sh            Linux ve Windows
#   motor/araclar/derle.sh linux      yalnız biri
# Linux'tan Windows programı üretmek için: rustup target add x86_64-pc-windows-gnu; apt install g++-mingw-w64-x86-64-posix
set -e; cd "$(dirname "$0")/.."; mkdir -p program; T="${1:-hepsi}"
if [ "$T" != windows ]; then cargo build --profile dagitim; cp target/dagitim/bagaj-motor program/bagaj-motor; cp target/dagitim/bagaj-oynatici program/oynatici-linux; fi
if [ "$T" != linux ]; then
  W=x86_64-pc-windows-gnu; export CXX_x86_64_pc_windows_gnu=x86_64-w64-mingw32-g++-posix CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER=x86_64-w64-mingw32-gcc-posix
  cargo build --profile dagitim --target $W; cp target/$W/dagitim/bagaj-motor.exe "program/Bagaj Motoru.exe"; cp target/$W/dagitim/bagaj-oynatici.exe program/oynatici.exe
fi
ls -la program
