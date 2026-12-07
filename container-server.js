const express = require("express");
const multer = require("multer");
const ffmpeg = require("fluent-ffmpeg");
const fs = require("fs");
const os = require("os");
const path = require("path");

ffmpeg.setFfmpegPath("/usr/bin/ffmpeg");
const app = express();
const upload = multer({
  dest: path.join(os.tmpdir(), "media-converter"),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set(["video/mp4","video/quicktime","video/webm","audio/mpeg","audio/mp3","audio/wav","audio/x-wav","audio/mp4"]);
    cb(allowed.has(file.mimetype) ? null : new Error("Upload MP4, MOV, WebM, MP3 or WAV media only."), allowed.has(file.mimetype));
  }
});
app.get("/api/health", (_req,res) => res.json({ok:true}));
app.post("/api/convert", upload.single("media"), (req,res) => {
  if (!req.file) return res.status(400).json({error:"Choose an authorized media file first."});
  const format = req.body.format === "mp3" ? "mp3" : "mp4";
  const input = req.file.path;
  const output = input + "." + format;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    for (const file of [input, output]) try { if (fs.existsSync(file)) fs.unlinkSync(file); } catch {}
  };
  res.on("close", cleanup);
  let command = ffmpeg(input).output(output);
  if (format === "mp3") command = command.noVideo().audioCodec("libmp3lame").audioBitrate(192);
  else command = command.videoCodec("libx264").audioCodec("aac").outputOptions(["-movflags +faststart"]);
  command
    .on("error", () => { if (!res.headersSent) res.status(422).json({error:"Conversion failed. Check that the media file is valid."}); cleanup(); })
    .on("end", () => res.download(output, (req.file.originalname.replace(/\.[^.]+$/, "") || "converted") + "." + format, cleanup))
    .run();
});
app.use((err,_req,res,_next) => res.status(err instanceof multer.MulterError ? 413 : 400).json({error:err.message || "Upload failed."}));
app.listen(8080, () => console.log("FFmpeg container listening on 8080"));
