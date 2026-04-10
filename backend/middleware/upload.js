import multer from "multer";
import path from "path";
import fs from "fs";

if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1e9);

    let ext = path.extname(file.originalname);
    
    if (!ext) {
      if (file.mimetype.startsWith("image/")) {
        ext = ".jpg";
      } else if (file.mimetype === "application/pdf") {
        ext = ".pdf";
      }
    }

    cb(null, uniqueName + ext);
  },
});

const fileFilter = (req, file, cb) => {

  const badTypes = /\.(exe|bat|cmd|sh|js)$/i;
  
  if (badTypes.test(path.extname(file.originalname))) {
    cb(new Error("Executable files are not allowed!"), false);
  } else {
    cb(null, true);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter,
});

export default upload;