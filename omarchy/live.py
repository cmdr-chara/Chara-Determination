#!/usr/bin/env python3
"""Chara · Determination — local GTK host for Wayland. No web server required."""
from pathlib import Path
import json
import os
import signal
import sys
from tempfile import NamedTemporaryFile
from urllib.parse import urlencode

os.environ["GDK_BACKEND"] = "wayland"
try:
    import gi
    gi.require_version("Gtk", "3.0")
    gi.require_version("Gdk", "3.0")
    gi.require_version("GtkLayerShell", "0.1")
    gi.require_version("WebKit2", "4.1")
    from gi.repository import Gdk, GLib, Gtk, GtkLayerShell as Layer, WebKit2
except (ValueError, ImportError) as err:
    sys.exit(f"{err}\nInstall the dependencies with sudo pacman -S --needed python-gobject gtk-layer-shell webkit2gtk-4.1")

if "--check" in sys.argv:
    sys.exit(0)

root = Path(__file__).resolve().parent
html = root / "index.html"
if not html.is_file():
    html = root.parent / "wallpaper" / "index.html"
if not html.is_file():
    sys.exit("The wallpaper folder is missing index.html.")
if not Gdk.Display.get_default() or not Layer.is_supported():
    sys.exit("Start the wallpaper from a Hyprland Wayland session.")

display = Gdk.Display.get_default()
windows = {}
state_dir = Path(os.environ.get("XDG_STATE_HOME") or Path.home() / ".local/state") / "chara-determination"
backgrounds = ("0-determination", "1-abyss", "3-storyfell", "4-facing-demons")

def decode_choice(raw):
    value = json.loads(raw)
    if not isinstance(value, dict) or value.get("character") not in ("chara", "demons", "storyfell", "forms"):
        raise ValueError("Invalid character")
    # Keep the character when upgrading from a removed iris or background.
    if value.get("expression") == "rift":
        value["expression"] = "natural"
    if value.get("background") == "1-abisso":
        value["background"] = "1-abyss"
    if value.get("background") == "2-frattura":
        value["background"] = backgrounds[0]
    if value.get("expression") not in ("natural", "eclipse") or value.get("background") not in backgrounds:
        raise ValueError("Invalid expression or background")
    choice = {key: value[key] for key in ("character", "expression", "background")}
    for key in ("demonshadow", "blackrose", "storyform", "secondform"):
        if isinstance(value.get(key), bool):
            choice[key] = value[key]
    return choice

def startup_query(number, background):
    query = {"omarchy": number, "background": background}
    try:
        raw = (state_dir / f"monitor-{number}.json").read_text(encoding="utf-8")
        query["saved"] = json.dumps(decode_choice(raw))
    except (OSError, ValueError):
        pass
    return "?" + urlencode(query)

def save_choice(_manager, result, number):
    # Save the choice even if the system disables local storage for file:// pages.
    try:
        data = decode_choice(result.get_js_value().to_string())
        state_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
        with NamedTemporaryFile("w", dir=state_dir, encoding="utf-8", delete=False) as tmp:
            json.dump(data, tmp)
        Path(tmp.name).replace(state_dir / f"monitor-{number}.json")
    except (OSError, ValueError) as error:
        print(f"Could not save the selection for display {number}. {error}", file=sys.stderr, flush=True)

theme_files = [
    Path.home() / ".local/state/omarchy/current/theme.name",
    Path.home() / ".config/omarchy/current/theme.name",
]
# The desktop background link moved between Omarchy releases.
def theme_and_variant():
    for target in theme_files:
        try:
            name = target.read_text(encoding="utf-8").strip().lower().replace(" ", "-")
        except OSError:
            continue
        if name != "chara-live":
            return False, ""
        stem = target.with_name("background").resolve().stem
        if stem == "1-abisso":
            stem = "1-abyss"
        return True, stem if stem in backgrounds else backgrounds[0]
    return True, backgrounds[0]

def report_error(_view, _event, _uri, error):
    print(f"Could not open the wallpaper. {error}", file=sys.stderr, flush=True)
    return False

def make_window(monitor, background_name, number):
    win = Gtk.Window(type=Gtk.WindowType.TOPLEVEL)
    win.set_title("Chara · Determination")
    win.set_decorated(False)
    win.set_accept_focus(False)
    win.set_focus_on_map(False)
    Layer.init_for_window(win)
    Layer.set_namespace(win, "chara-determination")
    # BOTTOM sits above the still background and below the windows and bar.
    Layer.set_layer(win, Layer.Layer.BOTTOM)
    Layer.set_monitor(win, monitor)
    Layer.set_exclusive_zone(win, -1)
    Layer.set_keyboard_mode(win, Layer.KeyboardMode.NONE)
    for edge in (Layer.Edge.TOP, Layer.Edge.BOTTOM, Layer.Edge.LEFT, Layer.Edge.RIGHT):
        Layer.set_anchor(win, edge, True)
    view = WebKit2.WebView()
    manager = view.get_user_content_manager()
    manager.connect("script-message-received::charaChoice", save_choice, number)
    manager.register_script_message_handler("charaChoice")
    background = Gdk.RGBA()
    background.parse("#10050d")
    view.set_background_color(background)
    view.connect("context-menu", lambda *_: True)
    view.connect("load-failed", report_error)
    view.load_uri(html.as_uri() + startup_query(number, background_name))
    win.add(view)
    win.show_all()
    return win

variant = None
def refresh(*_):
    global variant
    active, background_name = theme_and_variant()
    targets = [display.get_monitor(i) for i in range(display.get_n_monitors())] if active else []
    for monitor in list(windows):
        if monitor not in targets or variant != background_name:
            windows.pop(monitor).destroy()
    for number, monitor in enumerate(targets):
        if monitor not in windows:
            windows[monitor] = make_window(monitor, background_name, number)
    variant = background_name
    return GLib.SOURCE_CONTINUE

def stop(*_):
    for win in windows.values():
        win.destroy()
    Gtk.main_quit()
    return GLib.SOURCE_REMOVE

for sig in (signal.SIGTERM, signal.SIGINT):
    GLib.unix_signal_add(GLib.PRIORITY_DEFAULT, sig, stop)
GLib.timeout_add_seconds(2, refresh)
refresh()
Gtk.main()
