# Keyboard Opacity

A [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) plugin that makes the Steam Deck's on-screen keyboard translucent, so you can see what's behind it while you type.

![Preview](assets/preview.png)

## Features

- **Translucent keyboard**: turn the effect on or off.
- **Background opacity slider** (0–100%): fades the keyboard and key backgrounds while the key labels stay crisp and readable.
- **See through to the screen**: the keyboard floats over the page instead of pushing it up, so there's actually something to see through it.
- **Show keyboard to preview** button to check your settings right away.
- **Check & repair** button: opens the keyboard, looks for it again (including the backup way below), re-applies the opacity and tells you whether it worked, or what Steam changed if it couldn't fix it.

Settings are saved and applied automatically at startup.

## How it works

Steam normally shrinks the page above the keyboard and draws a dark blurred panel behind it, so simply lowering the keyboard's opacity shows nothing but black. This plugin injects a small stylesheet into the Steam UI that:

1. makes the keyboard and key backgrounds semi-transparent,
2. hides the dark backdrop behind the keyboard, and
3. (optionally) overlays the keyboard on the page instead of resizing it.

The keyboard is found by the readable parts of Steam's page: its `Layout_*` class, its DOM structure, and the CSS variables Steam's keyboard themes are built on. If a Steam update renames those classes, a backup kicks in automatically while the keyboard is on screen: the plugin finds the keyboard through Steam's own keyboard component and tags the same elements with `data-kbo` attributes for the stylesheet. Only a full redesign of Steam's keyboard (for example, renamed key colour variables) needs a plugin update, and **Check & repair** says when that's the case.

## Building

```sh
pnpm install
pnpm build
```

## License

BSD-3-Clause

## Installing

This plugin is not on the Decky Plugin Store. To install it:

1. In Decky, open **Settings → General** and turn on **Developer mode**.
2. Go to **Settings → Developer → Install Plugin from URL** and enter:
   `https://github.com/kaioh1990/decky-keyboard-opacity/releases/download/v1.5.0/Keyboard-Opacity-v1.5.0.zip`
