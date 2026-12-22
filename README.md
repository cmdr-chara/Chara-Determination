# Chara · Determination

A dark **Omarchy theme** with a plum background, coral borders and periwinkle terminal accents. Each of the four wallpapers comes with a still image and a silent Full HD video loop.

![Chara wallpaper with a sample desktop bar, terminal and color palette](preview.png)

## Install on Omarchy

Back up any changes in `~/.config/omarchy/themes/chara/` first. The installer replaces that folder and applies **Chara**.

```bash
omarchy theme install https://github.com/cmdr-chara/omarchy-chara-theme.git
```

Omarchy plays the loops when animations are enabled and supported. The theme installer does not start Chara Live. See the [Omarchy guide](omarchy/README.md) for all four wallpapers and local installation options.

## Interactive wallpaper

With **Chara Live on Omarchy** or **Wallpaper Engine on Windows**, Chara's eyes follow your pointer. Click an eye to switch characters, or click the cheek or hair to toggle a transformation. Each display remembers your choices.

[Watch the 15-second demo](Demo.mp4) · [Read the full guide](GUIDE.txt)

![Close-ups of Chara, Facing Demons and StoryFell Chara](Characters.png)

### Try it in your browser

Download and extract the project, then open `Characters.html` to choose a portrait. Compare the two expressions in `Irises.html`, or open `Preview.html` for a guided demo. Move the pointer to take control. The previews leave your desktop settings unchanged.

| Character | Click the cheek or hair |
| --- | --- |
| Chara | Switch between the original eyes and Eclipse |
| Facing Demons | Toggle Shadow. Choose **Normal** or **Shadow** in `Characters.html` to try either look. |
| StoryFell Chara | Toggle Black Rose |

### Windows · Wallpaper Engine

Start Wallpaper Engine from Steam and double-click `Activate-Windows.cmd`. It applies the wallpaper to monitor 0. Keep the project folder in place so Wallpaper Engine can load its files.

### Chara Live on Linux

To use the interactive wallpaper, open a terminal in the project folder and run the following commands. You can install Chara Live independently of the native theme.

```bash
sudo pacman -S --needed python-gobject gtk-layer-shell webkit2gtk-4.1
bash Omarchy.sh
```

| Command | What it does |
| --- | --- |
| `bash Omarchy.sh auto` | Start Chara Live now and at each login |
| `bash Omarchy.sh status` | Show the user service status |
| `bash Omarchy.sh stop` | Stop Chara Live and disable automatic startup |
| `bash Omarchy.sh theme` | Install the native theme from a separate download if you haven't installed it through Omarchy |

## Credits

The visual reference for Chara is [Stronger than You - Chara response Remake](https://www.youtube.com/watch?v=qg9IMJKnIAA) by [Clara Kraft](https://www.youtube.com/@clarakraft).

See the [full credits and references](GUIDE.txt) for the other portraits and transformations.
