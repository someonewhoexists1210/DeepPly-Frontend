import { useEffect, useRef, useCallback, useState } from "react";
import { Chess } from "chess.js"

const INT16_MAX = 32767;

function parseScore(infoLine) {
  const mateMatch = infoLine.match(/score mate (-?\d+)/);
  if (mateMatch) {
    const mate = parseInt(mateMatch[1], 10);
    const sign = mate >= 0 ? 1 : -1;
    return {
      score: sign * (INT16_MAX - Math.abs(mate)),
      mate,
      cp: null,
    };
  }

  const cpMatch = infoLine.match(/score cp (-?\d+)/);
  if (cpMatch) {
    const cp = parseInt(cpMatch[1], 10);
    return { score: cp, mate: null, cp };
  }

  return null;
}

function parsePV(infoLine) {
  const pvMatch = infoLine.match(/ pv (.+)$/);
  return pvMatch ? pvMatch[1].trim() : "";
}

function parseMultiPVIndex(infoLine) {
  const match = infoLine.match(/multipv (\d+)/);
  return match ? parseInt(match[1], 10) : 1;
}

export function useGameAnalysis({
  moves = [],
  depth = 12,
  multiPV = 2,
  startFen = null,
}) {
  const workerRef = useRef(null);
  const cancelledRef = useRef(false);
  const runningRef = useRef(false);
  const resolveRef = useRef(null);
  const readyResolveRef = useRef(null);
  const readyPromiseRef = useRef(null);
  const pvBucketRef = useRef({});

  const [isReady, setIsReady] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState([]);

  useEffect(() => {
    readyPromiseRef.current = new Promise((resolve) => {
      readyResolveRef.current = resolve;
    });

    const worker = new Worker("/stockfish/stockfish.js");
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const line = typeof e.data === "string" ? e.data : "";

      if (line === "uciok") {
        setIsReady(true);
        readyResolveRef.current?.();
        readyResolveRef.current = null;
      }

      if (line === "readyok") {
        readyResolveRef.current?.();
        readyResolveRef.current = null;
      }

      if (line.startsWith("info") && line.includes(" pv ")) {
        const idx = parseMultiPVIndex(line);
        pvBucketRef.current[idx] = line;
      }

      if (line.startsWith("bestmove")) {
        if (resolveRef.current) {
          resolveRef.current({ ...pvBucketRef.current });
          resolveRef.current = null;
        }
      }
    };

    worker.postMessage("uci");

    return () => {
      worker.postMessage("quit");
      worker.terminate();
    };
  }, []);



  const send = useCallback((cmd) => {
    workerRef.current?.postMessage(cmd);
  }, []);

  const waitForReady = useCallback(() => {
    return new Promise((resolve) => {
      readyResolveRef.current = resolve;
      send("isready");
    });
  }, [send]);

  const analyzePosition = useCallback(
    (fen) => {
      return new Promise((resolve) => {
        pvBucketRef.current = {};
        resolveRef.current = resolve;

        const posCmd = `position fen ${fen}`;

        send(posCmd);
        send(`go depth ${depth}`);
      });
    },
    [send, depth, multiPV, startFen]
  );

  const start = useCallback(async (movesOverride = moves) => {
    const movesToAnalyze = Array.isArray(movesOverride) ? movesOverride : [];

    if (runningRef.current || movesToAnalyze.length === 0) return [];

    send(`setoption name MultiPV value ${multiPV}`);
    send("setoption name Hash value 128");
    // send("setoption name Threads value 4");
    send("ucinewgame");

    await waitForReady();

    cancelledRef.current = false;
    runningRef.current = true;
    setIsRunning(true);
    setProgress(0);
    setResults([]);

    const allResults = [];
    const times = [];
    const chess = new Chess();

    for (let i = 0; i < movesToAnalyze.length; i++) {
      var startTime = performance.now();
      if (cancelledRef.current) break;

      // chess.js accepts SAN, but the UCI engine needs long algebraic (e2e4).
      const applied = chess.move(movesToAnalyze[i]);
      if (!applied) break;

      const fen = chess.fen()

      const rawPVs = await analyzePosition(fen);

      const movePVs = [];
      for (let pv = 1; pv <= multiPV; pv++) {
        const line = rawPVs[pv];
        if (!line) continue;

        const evaluation = parseScore(line);
        if (!evaluation) continue;

        movePVs.push({
          evaluation,
          line: parsePV(line),
        });
        
        console.log(`Analysed move ${i + 1}/${movesToAnalyze.length}`);
      }

      var endTime = performance.now();
      times.push(endTime - startTime);
      allResults.push({ fen: chess.fen(), move: movesToAnalyze[i], index: i, variations: movePVs });
      setResults([...allResults]);
      setProgress(i + 1);
    }
    console.log(times)

    runningRef.current = false;
    setIsRunning(false);
    return allResults;
  }, [moves, analyzePosition, multiPV, waitForReady]);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    runningRef.current = false;
    send("stop");
  }, [send]);

  return {
    results,
    progress,
    total: moves.length,
    isRunning,
    isReady,
    start,
    cancel,
  };
}