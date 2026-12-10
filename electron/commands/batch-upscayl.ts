import fs from "fs";
import { getMainWindow } from "../main-window";
import {
  childProcesses,
  savedCustomModelsPath,
  setStopped,
  stopped,
} from "../utils/config-variables";
import logit from "../utils/logit";
import { restoreOldPhoto } from "../utils/restore-old-photo";
import { spawnUpscayl } from "../utils/spawn-upscayl";
import {
  getBatchArguments,
  getBatchDenoiseArguments,
} from "../utils/get-arguments";
import slash from "../utils/slash";
import { modelsPath } from "../utils/get-resource-paths";
import { ELECTRON_COMMANDS } from "../../common/electron-commands";
import { BatchUpscaylPayload } from "../../common/types/types";
import showNotification from "../utils/show-notification";
import { MODELS } from "../../common/models-list";

const batchUpscayl = async (event, payload: BatchUpscaylPayload) => {
  const mainWindow = getMainWindow();
  if (!mainWindow) return;

  const tileSize = payload.tileSize;
  const compression = payload.compression;
  const ttaMode = payload.ttaMode;
  const scale = payload.scale;
  const useCustomWidth = payload.useCustomWidth;
  const customWidth = useCustomWidth ? payload.customWidth : "";
  const model = payload.model;
  const gpuId = payload.gpuId;
  const saveImageAs = payload.saveImageAs;
  // GET THE IMAGE DIRECTORY
  let inputDir = decodeURIComponent(payload.batchFolderPath);
  // GET THE OUTPUT DIRECTORY
  let outputFolderPath = decodeURIComponent(payload.outputPath);
  const outputFolderName = `upscayl_${saveImageAs}_${model}_${
    useCustomWidth ? `${customWidth}px` : `${scale}x`
  }`;
  outputFolderPath += slash + outputFolderName;
  // CREATE THE OUTPUT DIRECTORY
  if (!fs.existsSync(outputFolderPath)) {
    fs.mkdirSync(outputFolderPath, { recursive: true });
  }

  const restoreMode = payload.restoreMode;
  let restoreTempDir = "";
  if (restoreMode) {
    restoreTempDir =
      decodeURIComponent(payload.outputPath) + slash + "upscayl_restore_temp";
    if (!fs.existsSync(restoreTempDir)) {
      fs.mkdirSync(restoreTempDir, { recursive: true });
    }
    for (const file of fs.readdirSync(inputDir)) {
      if (/\.(png|jpe?g|webp)$/i.test(file)) {
        const dstName = file.replace(/\.(png|jpe?g|webp)$/i, ".png");
        const ok = restoreOldPhoto(
          inputDir + slash + file,
          restoreTempDir + slash + dstName,
        );
        if (!ok) {
          fs.copyFileSync(inputDir + slash + file, restoreTempDir + slash + dstName);
        }
      }
    }
    inputDir = restoreTempDir;
  }
  const denoiseMode = payload.denoiseMode || restoreMode;
  let denoiseTempDir = "";
  if (denoiseMode) {
    denoiseTempDir =
      decodeURIComponent(payload.outputPath) + slash + "upscayl_denoise_temp";
    if (!fs.existsSync(denoiseTempDir)) {
      fs.mkdirSync(denoiseTempDir, { recursive: true });
    }
    const denoiseOk = await new Promise<boolean>((resolve) => {
      const dp = spawnUpscayl(
        getBatchDenoiseArguments({
          inputDir,
          outputDir: denoiseTempDir,
          modelsPath,
          gpuId,
          tileSize,
        }),
        logit,
      );
      childProcesses.push(dp);
      let failedD = false;
      dp.process.stderr.on("data", (data: any) => {
        data = data.toString();
        logit(data);
        mainWindow.webContents.send(
          ELECTRON_COMMANDS.FOLDER_UPSCAYL_PROGRESS,
          data,
        );
        if (data.includes("Error") || data.includes("failed")) {
          failedD = true;
        }
      });
      dp.process.on("error", () => resolve(false));
      dp.process.on("close", () => resolve(!failedD && !stopped));
    });
    if (!denoiseOk) {
      mainWindow.setProgressBar(-1);
      mainWindow.webContents.send(
        ELECTRON_COMMANDS.UPSCAYL_ERROR,
        "Noise reduction failed.",
      );
      return;
    }
    inputDir = denoiseTempDir;
  }

  const isDefaultModel = model in MODELS;

  // UPSCALE
  const upscayl = spawnUpscayl(
    getBatchArguments({
      inputDir,
      outputDir: outputFolderPath,
      modelsPath: isDefaultModel
        ? modelsPath
        : (savedCustomModelsPath ?? modelsPath),
      model,
      gpuId,
      saveImageAs,
      scale,
      customWidth,
      compression,
      tileSize,
      ttaMode,
    }),
    logit,
  );

  childProcesses.push(upscayl);

  setStopped(false);
  let failed = false;
  let encounteredError = false;

  const onData = (data: any) => {
    if (!mainWindow) return;
    data = data.toString();
    mainWindow.webContents.send(
      ELECTRON_COMMANDS.FOLDER_UPSCAYL_PROGRESS,
      data.toString(),
    );
    if (
      (data as string).includes("Error") ||
      (data as string).includes("failed")
    ) {
      logit("❌ ", data);
      encounteredError = true;
      onError(data);
    } else if (data.includes("Resizing")) {
      mainWindow.webContents.send(ELECTRON_COMMANDS.SCALING_AND_CONVERTING);
    }
  };
  const onError = (data: any) => {
    if (!mainWindow) return;
    mainWindow.setProgressBar(-1);
    mainWindow.webContents.send(
      ELECTRON_COMMANDS.FOLDER_UPSCAYL_PROGRESS,
      data.toString(),
    );
    failed = true;
    upscayl.kill();
    mainWindow &&
      mainWindow.webContents.send(
        ELECTRON_COMMANDS.UPSCAYL_ERROR,
        `Error upscaling images! ${data}`,
      );
    return;
  };
  const onClose = () => {
    if (denoiseTempDir) {
      try {
        fs.rmSync(denoiseTempDir, { recursive: true, force: true });
      } catch {}
    }
    if (restoreTempDir) {
      try {
        fs.rmSync(restoreTempDir, { recursive: true, force: true });
      } catch {}
    }
    if (!mainWindow) return;
    if (!failed && !stopped) {
      logit("💯 Done upscaling");
      upscayl.kill();
      mainWindow.webContents.send(
        ELECTRON_COMMANDS.FOLDER_UPSCAYL_DONE,
        outputFolderPath,
      );
      if (!encounteredError) {
        showNotification("Upscayled", "Images upscayled successfully!");
      } else {
        showNotification(
          "Upscayled",
          "Images were upscayled but encountered some errors!",
        );
      }
    } else {
      upscayl.kill();
    }
  };
  upscayl.process.stderr.on("data", onData);
  upscayl.process.on("error", onError);
  upscayl.process.on("close", onClose);
};

export default batchUpscayl;
