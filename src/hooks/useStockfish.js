import { useEffect, useRef, useCallback, useState } from "react";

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
  depth = 20,
  multiPV = 1,
  startFen = null,
}) {
  const workerRef = useRef(null);
  const cancelledRef = useRef(false);
  const resolveRef = useRef(null);
  const pvBucketRef = useRef({});

  const [isReady, setIsReady] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState([]);

  useEffect(() => {
    const worker = new Worker("/stockfish/stockfish.js");
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const line = typeof e.data === "string" ? e.data : "";

      if (line === "uciok") {
        setIsReady(true);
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

  const analyzePosition = useCallback(
    (movesUpTo) => {
      return new Promise((resolve) => {
        pvBucketRef.current = {};
        resolveRef.current = resolve;

        send("ucinewgame");
        send("isready");

        const posCmd = startFen
          ? `position fen ${startFen}` +
            (movesUpTo.length ? ` moves ${movesUpTo.join(" ")}` : "")
          : `position startpos` +
            (movesUpTo.length ? ` moves ${movesUpTo.join(" ")}` : "");

        send(posCmd);
        send(`setoption name MultiPV value ${multiPV}`);
        send(`go depth ${depth}`);
      });
    },
    [send, depth, multiPV, startFen]
  );

  const start = useCallback(async () => {
    if (!isReady || isRunning || moves.length === 0) return;

    cancelledRef.current = false;
    setIsRunning(true);
    setProgress(0);
    setResults([]);

    const allResults = [];

    for (let i = 0; i < moves.length; i++) {
      if (cancelledRef.current) break;

      const movesUpTo = moves.slice(0, i + 1);
      const rawPVs = await analyzePosition(movesUpTo);

      const movePVs = [];
      for (let pv = 1; pv <= multiPV; pv++) {
        const line = rawPVs[pv];
        if (!line) continue;

        const evaluation = parseScore(line);
        if (!evaluation) continue;

        movePVs.push({
          evaluation,
          pv: parsePV(line),
        });
      }

      allResults.push(movePVs);
      setResults([...allResults]);
      setProgress(i + 1);
    }

    setIsRunning(false);
    return allResults;
  }, [isReady, isRunning, moves, analyzePosition, multiPV]);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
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