# 6. Audio files are made by a command, under names that change with their contents

Status: accepted, 2026-12-31

## Context

Every song is needed as a small file for playback and in three formats for downloads, with tags and archives. The masters are WAV files on the owner's Mac. The files are too large for git and for the site's hosting.

## Decision

- `pnpm music` makes everything from the masters with `ffmpeg`, uploads it to R2 with `curl` and writes the names and durations to `audio.json` in the release's folder. It is written last, so the site never names a file that is not in the storage. After `--no-upload` it says so, and the site does not build.
- The player gets Opus at 160 kbit/s **in MP4**, and MP3 where the browser does not know it.
- Downloads are MP3 at 320 kbit/s, and FLAC and WAV with the sound of the master unchanged. The tags are in all three, the cover in MP3 and FLAC, and as a file in archives.
- Names have a hash of the master, the tags, the cover, the settings of `ffmpeg` and the name for saving. So files can be cached forever, and one that exists is never made or uploaded again.
- The development server plays the files from the `recordings` folder, and from the storage when they are not there.

## Alternatives

- Opus in Ogg, its usual container: Safari takes the length and the position from the average bit rate ([293310](https://bugs.webkit.org/show_bug.cgi?id=293310)). Checked in Safari 27.3 on 2026-12-30: a song of 4:00 was shown as 5:14, and jumps missed by up to 10 seconds. In MP4 both were exact.
- Opus in WebM: its length was right too, but its sound could not be checked in the same way.
- MP3 for playback too: one file less, but twice the traffic for listeners.
- Archives made by the `zip` of macOS: it does not mark names as Unicode, and Windows shows other letters instead. The `tar` of macOS does.
- `wrangler` or an S3 client for uploads: a dependency for what `curl` on a Mac does.

## Consequences

The command needs a Mac with `ffmpeg` and the masters; the site is built without them. Files of older versions stay in the storage, because an open page may still play them, and have to be deleted by hand. A master with 32-bit float samples stays so in WAV, but FLAC has 24 bits.
