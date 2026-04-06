import { Chess } from "chess.js";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const pieceMap: Record<string, string> = {
  p: "♟",
  r: "♜",
  n: "♞",
  b: "♝",
  q: "♛",
  k: "♚",
  P: "♙",
  R: "♖",
  N: "♘",
  B: "♗",
  Q: "♕",
  K: "♔",
};

// const sampleMoves = ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6"];

export default function HomeScreen() {
  const [game, setGame] = useState(() => new Chess());
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [whiteTime, setWhiteTime] = useState(600);
  const [blackTime, setBlackTime] = useState(600);
  const [status, setStatus] = useState("Waiting for game to begin...");
  const [currentTurn, setCurrentTurn] = useState<"w" | "b">("w");
  const [moveIndex, setMoveIndex] = useState(0);
  const [isRobotThinking, setIsRobotThinking] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setWhiteTime((prev) => (currentTurn === "w" && prev > 0 ? prev - 1 : prev));
      setBlackTime((prev) => (currentTurn === "b" && prev > 0 ? prev - 1 : prev));
    }, 1000);

    return () => clearInterval(timer);
  }, [currentTurn]);

  const handleRobotTurn = async () => {
    if (isRobotThinking) return;

    if (currentTurn !== "b") {
      Alert.alert("Not robot's turn", "The robot can only move on Black's turn.");
      return;
    }

    try {
      setIsRobotThinking(true);
      setStatus("Sending turn to robot...");

      const response = await fetch("http://YOUR_SERVER_IP:8000/robot-move", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fen: game.fen(),
          whiteTime,
          blackTime,
          robotColor: "b",
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      if (!data.move) {
        throw new Error("No move returned from robot service.");
      }

      const newGame = new Chess(game.fen());
      const result = newGame.move(data.move);

      if (!result) {
        throw new Error(`Illegal move returned: ${data.move}`);
      }

      setGame(newGame);
      setMoveHistory(newGame.history());
      setCurrentTurn(newGame.turn());
      setStatus(
        data.status ??
          `Robot played ${result.san}${data.executed ? " and executed the move." : "."}`
      );
    } catch (error) {
      console.error(error);
      setStatus("Robot move failed.");
      Alert.alert("Robot Move Error", String(error));
    } finally {
      setIsRobotThinking(false);
    }
  };

  // useEffect(() => {
  //   const moveTimer = setInterval(() => {
  //     if (moveIndex >= sampleMoves.length) {
  //       setStatus("Demo complete.");
  //       return;
  //     }

  //     const newGame = new Chess(game.fen());
  //     const move = sampleMoves[moveIndex];
  //     const result = newGame.move(move);

  //     if (result) {
  //       setGame(newGame);
  //       setMoveHistory(newGame.history());
  //       setCurrentTurn(newGame.turn());
  //       setStatus(`Move detected: ${result.san}`);
  //       setMoveIndex((prev) => prev + 1);
  //     }
  //   }, 3000);

  //   return () => clearInterval(moveTimer);
  // }, [game, moveIndex]);

  const board = useMemo(() => game.board(), [game]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Live Chess Feed</Text>

      <View style={styles.statusBox}>
        <Text style={styles.statusText}>{status}</Text>
        <Text style={styles.turnText}>
          Turn: {currentTurn === "w" ? "White" : "Black"}
        </Text>
      </View>

      <View style={styles.clockRow}>
        <View style={styles.clockBox}>
          <Text style={styles.clockLabel}>White</Text>
          <Text style={styles.clockText}>{formatTime(whiteTime)}</Text>
        </View>

        <View style={styles.clockBox}>
          <Text style={styles.clockLabel}>Black</Text>
          <Text style={styles.clockText}>{formatTime(blackTime)}</Text>
        </View>
      </View>

      <View style={styles.buttonRow}>
        <Pressable
          style={[
            styles.robotButton,
            (isRobotThinking || currentTurn !== "b") && styles.robotButtonDisabled,
          ]}
          onPress={handleRobotTurn}
          disabled={isRobotThinking || currentTurn !== "b"}
        >
          <Text style={styles.robotButtonText}>
            {isRobotThinking ? "Robot Moving..." : "Pass Turn"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.boardContainer}>
        {board.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.boardRow}>
            {row.map((square, colIndex) => {
              const isLight = (rowIndex + colIndex) % 2 === 0;
              return (
                <View
                  key={`${rowIndex}-${colIndex}`}
                  style={[
                    styles.square,
                    { backgroundColor: isLight ? "#f0d9b5" : "#b58863" },
                  ]}
                >
                  <Text style={styles.pieceText}>
                    {square ? pieceMap[square.color === "w" ? square.type.toUpperCase() : square.type] : ""}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.movesSection}>
        <Text style={styles.movesTitle}>Move History</Text>
        <FlatList
          data={moveHistory}
          keyExtractor={(_, index) => index.toString()}
          numColumns={2}
          renderItem={({ item, index }) => (
            <Text style={styles.moveItem}>
              {index + 1}. {item}
            </Text>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#eef3f8",
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  statusBox: {
    backgroundColor: "#ffffff",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
  },
  turnText: {
    marginTop: 4,
    fontSize: 14,
    color: "#444",
  },
  clockRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 12,
  },
  clockBox: {
    flex: 1,
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  clockLabel: {
    fontSize: 14,
    color: "#555",
  },
  clockText: {
    fontSize: 26,
    fontWeight: "700",
    marginTop: 4,
  },
  boardContainer: {
    alignSelf: "center",
    borderWidth: 2,
    borderColor: "#333",
  },
  boardRow: {
    flexDirection: "row",
  },
  square: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  pieceText: {
    fontSize: 28,
  },
  movesSection: {
    marginTop: 18,
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 12,
  },
  movesTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  moveItem: {
    width: "50%",
    fontSize: 15,
    marginBottom: 6,
  },
  buttonRow: {
  marginBottom: 16,
  },

  robotButton: {
    backgroundColor: "#1f6feb",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },

  robotButtonDisabled: {
    opacity: 0.55,
  },

  robotButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
});