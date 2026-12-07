const express = require("express");
const multer = require("multer");
const ffmpeg = require("fluent-ffmpeg");
const ffmpegPath = require("ffmpeg-static");
const fs = require("fs");
const os = require("os");
const path = require("path");

ffmpeg.setFfmpegPath(ffmpegPath);
const app = express();
const PORT = process.env.PORT || 3000;
const upload = multer({
  dest: path.join(os.tmpdir(), "media-converter-uploads"),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set(["video/mp4","video/quicktime","video/webm","audio/mpeg","audio/mp3","audio/wav","audio/x-wav","audio/mp4"]);
    cb(allowed.has(file.mimetype) ? null : new Error("Unsupported media type. Upload MP4, MOV, WebM, MP3 or WAV."), allowed.has(file.mimetype));
  }
});
app.use(express.static(path.join(__dirname, "public")));
app.get("/api/health", (_req,res) => res.json({ok:true}));
app.post("/api/convert", upload.single("media"), (req,res) => {
  if (!req.file) return res.status(400).json({error:"Choose a media file first."});
  const format = req.body.format === "mp3" ? "mp3" : "mp4";
  const input = req.file.path;
  const output = input + "." + format;
  let finished = false;
  const cleanup = () => {
    for (const file of [input, output]) try { if (fs.existsSync(file)) fs.unlinkSync(file); } catch {}
  };
  res.on("close", () => { if (!finished) cleanup(); });
  let command = ffmpeg(input).output(output);
  if (format === "mp3") command = command.noVideo().audioCodec("libmp3lame").audioBitrate(192);
  else command = command.videoCodec("libx264").audioCodec("aac").outputOptions(["-movflags +faststart"]);
  command
    .on("error", err => { if (!res.headersSent) res.status(422).json({error:"Could not convert this file. Please check that it is a valid media file."}); finished=true; cleanup(); })
    .on("end", () => {
      finished=true;
      res.download(output, (req.file.originalname.replace(/\.[^.]+$/, "") || "converted") + "." + format, cleanup);
    }).run();
});
app.use((err,_req,res,_next) => res.status(err instanceof multer.MulterError ? 413 : 400).json({error:err.message || "Upload failed."}));
app.listen(PORT, () => console.log("Media converter running on port " + PORT));
