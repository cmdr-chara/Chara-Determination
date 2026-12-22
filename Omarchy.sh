#!/usr/bin/env bash
# Chara · Determination. Run this script as the user logged in to Omarchy.
set -euo pipefail
cd -- "$(dirname -- "$0")"
source_theme=$PWD
assets=$HOME/.local/share/chara-determination
themes=$HOME/.config/omarchy/themes
units=$HOME/.config/systemd/user
unit=chara-live.service
mode=${1:-live}

# Accept the previous unit only if it matches the original release exactly.
is_chara_unit() {
  local installed="$units/$unit"
  [[ -f "$installed" && ! -L "$installed" ]] || return 1
  cmp -s "omarchy/$unit" "$installed" ||
    [[ $(sha256sum < "$installed" | cut -d ' ' -f1) == 03f3ba38f87f11027228485ec4fe8209a36f00c2593f6c19049bd77b76e8dae8 ]]
}

case "$mode" in
  help|aiuto|-h|--help)
    cat <<'HELP'
bash Omarchy.sh           Install Chara Live and start it for this session
bash Omarchy.sh auto      Start Chara Live now and at each login
bash Omarchy.sh theme     Apply the native Chara theme with video loops
bash Omarchy.sh stop      Stop Chara Live and disable automatic startup
bash Omarchy.sh status    Show the service status
HELP
    exit 0 ;;
  status|stato) systemctl --user status "$unit" --no-pager; exit ;;
  stop)
    if is_chara_unit; then
      systemctl --user disable --now "$unit"
    elif [[ -e "$units/$unit" || -L "$units/$unit" ]]; then
      echo "Another service uses the name $unit. Leaving it unchanged." >&2
      exit 1
    fi
    echo "Chara Live is off. Choose another theme in the Omarchy menu."
    exit 0 ;;
  theme|tema) mode=theme ;;
  live|auto) ;;
  *) echo "Run bash Omarchy.sh --help for usage." >&2; exit 2 ;;
esac
if [[ -z "${WAYLAND_DISPLAY:-}" ]]; then
  echo 'Run this command from a terminal in your Omarchy session.' >&2
  exit 1
fi
if command -v omarchy-theme-set >/dev/null; then
  apply=(omarchy-theme-set)
elif command -v omarchy >/dev/null; then
  apply=(omarchy theme set)
else
  echo 'Could not find the Omarchy theme command.' >&2
  exit 1
fi
name=chara
if [[ "$mode" != theme ]]; then
  name=chara-live
  if ! /usr/bin/python3 omarchy/live.py --check; then
    echo "Run bash Omarchy.sh theme to use native loops without extra packages." >&2
    exit 1
  fi
  if ! systemctl --user show-environment >/dev/null; then
    echo "No systemd user session is available. You can run bash Omarchy.sh theme instead." >&2
    exit 1
  fi
  if [[ -e "$units/$unit" || -L "$units/$unit" ]] && ! is_chara_unit; then
    echo "Another service uses the name $unit. Leaving it unchanged." >&2
    exit 1
  fi
fi
target=$themes/$name
check_path() {
  if [[ -L "$1" || ( -e "$1" && ! -f "$1/.chara-determination" ) ]]; then
    echo "$1 already exists. Leaving your files unchanged." >&2
    exit 1
  fi
}
check_path "$target"
if [[ "$mode" != theme ]]; then check_path "$assets"; fi
# Keep system themes and compositor settings unchanged.
mkdir -p "$target/backgrounds"
touch "$target/.chara-determination"
install -m 644 "$source_theme/colors.toml" "$source_theme/preview.png" "$target/"
install -m 644 "$source_theme"/backgrounds/*.png "$target/backgrounds/"
# Archive a retired background only if it matches the original file.
archive_previous() {
  local old="$target/backgrounds/$1" backup="$target/.previous" expected="$2"
  [[ -f "$old" && ! -L "$old" && ! -L "$backup" ]] || return 0
  [[ "$(sha256sum < "$old" | cut -d ' ' -f1)" == "$expected" ]] || return 0
  mkdir -p "$backup"
  mv -n -- "$old" "$backup/"
}
archive_previous 1-abisso.png 20a22ed291a5bfee797e0aa925051a9d0e5664778fce4f8e54a42a0be18f3450
archive_previous 3-brace.png 4184ee91d44b2e7ccc83b544e428d62264ff7006e6f9eb5224270faf3072a33c
archive_previous 2-frattura.png 96ba74be9b67f50fb3d9c2a39642b4ff8617ccf40a269660e49c60856a625922
# Keep custom images when retiring the two older PNGs.
for old in "$target"/backgrounds/[56]-*.png; do
  [[ -f "$old" && ! -L "$old" ]] || continue
  case "${old##*/}" in
    5-*) archive_previous "${old##*/}" c3a346a5b8bec9e657b5e9de109daa74740050bb157ca7981972a36cd8aee284 ;;
    6-*) archive_previous "${old##*/}" c76a36f5ca1b28b38b7fea0a93c24fa3efde5783e9eddbc62dc9ba0a52ba4f7b ;;
  esac
done
if [[ "$mode" == theme ]]; then
  mkdir -p "$target/backgrounds/loops"
  install -m 644 "$source_theme"/backgrounds/loops/*.mp4 "$target/backgrounds/loops/"
  archive_previous loops/1-abisso.mp4 3daabffa07391189a1b98aa688d723ddd29312b486873e750a667aa3fa0ba696
  archive_previous loops/3-brace.mp4 bb2b4bf357de78c660a4768aae6ce2676cd3818f81284afbe869f6bc2370779a
  archive_previous loops/2-frattura.mp4 5bae42d9cad769f872408edad52719a3bb89bc18f6d0d6a4aa319c597b460472
  if is_chara_unit; then
    systemctl --user stop "$unit"
  fi
else
  # Run one animation at a time. The lock screen can use the still images.
  mkdir -p "$assets" "$units"
  touch "$assets/.chara-determination"
  install -m 644 wallpaper/{chara.png,cast.js,portrait.js,motion.js,index.html} omarchy/live.py "$assets/"
  if [[ -f wallpaper/form-base.png && -f wallpaper/form-alternate.png ]]; then
    install -m 644 wallpaper/{form-base,form-alternate}.png "$assets/"
  elif [[ -f wallpaper/forma-base.png && -f wallpaper/forma-adulta.png ]]; then
    install -m 644 wallpaper/{forma-base,forma-adulta}.png "$assets/"
  fi
  if [[ ! -e "$assets/settings.js" ]]; then install -m 644 wallpaper/settings.js "$assets/"; fi
  install -m 644 "omarchy/$unit" "$units/"
  systemctl --user daemon-reload
fi
"${apply[@]}" "$name"
if [[ "$mode" == theme ]]; then
  echo 'Chara is active. Omarchy plays loops when supported and enabled.'
  exit 0
fi
if [[ "$mode" == auto ]]; then systemctl --user enable "$unit"; fi
systemctl --user restart "$unit"
sleep 2
if ! systemctl --user is-active --quiet "$unit"; then
  journalctl --user -u "$unit" -n 8 --no-pager >&2
  exit 1
fi
echo 'Chara Live is running. Click an eye to switch characters. Your choice persists across restarts.'
echo 'Run bash Omarchy.sh stop to stop Chara Live.'
