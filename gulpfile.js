
const { src, dest, series } = require("gulp");
const concat = require("gulp-concat");

const { rmSync, mkdirSync } = require("fs");

function clearPackageDir(cb) {
  rmSync("./package/", { recursive: true, force: true });
  mkdirSync("./package/");
  cb();
}

// One script for the <script> tag: the webpack runtime, polyfills (zone.js) and the app
function concatJs() {
  return src(["./catalog/dist/runtime.js", "./catalog/dist/polyfills.js", "./catalog/dist/main.js"], { allowEmpty: false })
    .pipe(concat("catalog.js"))
    .pipe(dest("./package/"));
}

function copyAssets() {
  const assets = [
    "./catalog/dist/3rdpartylicenses.txt"
  ];
  return src(assets).pipe(dest("./package/"));
}

exports.buildPackage = series(clearPackageDir, concatJs, copyAssets);
