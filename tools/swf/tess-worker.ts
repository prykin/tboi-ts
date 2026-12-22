import {parentPort} from "node:worker_threads";
import type {Layer} from "./shape.ts";
import {buildMesh} from "./shape.ts";

parentPort!.on("message", (job: {key: string; layers: Layer[]; tol?: number}) => {
    try {
        parentPort!.postMessage({key: job.key, mesh: buildMesh(job.layers, job.tol)});
    } catch (e) {
        parentPort!.postMessage({key: job.key, error: String(e)});
    }
});
