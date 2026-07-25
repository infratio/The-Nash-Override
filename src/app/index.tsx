import { evaluate, format, parse } from "mathjs";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function App() {
  const [equation, setEquation] = useState("");
  const [result, setResult] = useState("");
  const [steps, setSteps] = useState([]);
  const [isCloudLoading, setIsCloudLoading] = useState(false);

  // --- THE CLOUD ENGINE (WITH PROXY FIX) ---
  const askWolfram = async () => {
    if (equation.trim() === "") return;
    const APP_ID = "9J9228R6VT"; // Your Nash Override Key

    setIsCloudLoading(true);
    setResult("Consulting Cloud...");
    setSteps([]);

    try {
      // The original Wolfram URL
      const wolframUrl = `https://api.wolframalpha.com/v1/result?i=${encodeURIComponent(equation)}&appid=${APP_ID}`;

      // We wrap it in a proxy to bypass the web browser's CORS security block
      const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(wolframUrl)}`;

      const response = await fetch(proxyUrl);

      if (response.ok) {
        const text = await response.text();
        setResult(text);
      } else {
        setResult("Cloud Engine: Could not compute.");
      }
    } catch (error) {
      setResult("Cloud Connection Failed.");
    } finally {
      setIsCloudLoading(false);
    }
  };

  // --- THE LOCAL ENGINE (STEP-BY-STEP REMAINS UNTOUCHED) ---
  const evaluateLocal = (text) => {
    try {
      if (text.trim() === "") {
        setResult("");
        setSteps([]);
        return;
      }

      const calc = evaluate(text);
      const cleanNumber = format(calc, { precision: 14 });

      if (typeof calc === "function") {
        setResult(".");
        setSteps([]);
      } else {
        setResult(cleanNumber);
      }

      // THIS IS YOUR STEP-BY-STEP LOGIC
      const currentSteps = [];
      const node = parse(text);

      node.traverse(function (childNode) {
        if (childNode.isOperatorNode || childNode.isFunctionNode) {
          try {
            const stepResult = format(childNode.evaluate(), { precision: 8 });
            currentSteps.push(`${childNode.toString()} = ${stepResult}`);
          } catch (e) {
            // Ignore partial steps
          }
        }
      });

      const uniqueSteps = [...new Set(currentSteps)].reverse();
      setSteps(uniqueSteps);
    } catch (error) {
      setResult(".");
      setSteps([]);
    }
  };

  const handleTextChange = (text) => {
    setEquation(text);
    evaluateLocal(text);
  };

  const handleKeypadPress = (val) => {
    const newEq = equation + val;
    setEquation(newEq);
    evaluateLocal(newEq);
  };

  const handleDelete = () => {
    const newEq = equation.slice(0, -1);
    setEquation(newEq);
    evaluateLocal(newEq);
  };

  const handleClear = () => {
    setEquation("");
    setResult("");
    setSteps([]);
  };

  const advancedKeys = [
    "(",
    ")",
    "sin(",
    "cos(",
    "tan(",
    "sqrt(",
    "ln(",
    "log(",
    "^",
    "!",
    "pi",
    "e",
  ];

  const numPad = [
    ["7", "8", "9", "/"],
    ["4", "5", "6", "*"],
    ["1", "2", "3", "-"],
    ["C", "0", ".", "+"],
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <View style={styles.displayContainer}>
        <TextInput
          style={styles.input}
          placeholder="Enter math or text..."
          placeholderTextColor="#333333"
          value={equation}
          onChangeText={handleTextChange}
          keyboardType="default"
          autoCapitalize="none"
          autoCorrect={false}
        />

        {isCloudLoading ? (
          <ActivityIndicator
            size="large"
            color="#ffffff"
            style={{ marginTop: 20, alignSelf: "flex-start" }}
          />
        ) : (
          <Text style={styles.resultText}>
            {result && result !== "." ? `= ${result}` : result}
          </Text>
        )}

        {/* STEP-BY-STEP UI RENDERING HERE */}
        {steps.length > 0 && result !== "." && !isCloudLoading && (
          <View style={styles.stepsContainer}>
            <Text style={styles.stepsHeader}>LOCAL AST COMPUTATION:</Text>
            <ScrollView
              style={styles.stepsList}
              showsVerticalScrollIndicator={false}
            >
              {steps.map((step, index) => (
                <Text key={index} style={styles.stepText}>
                  [{index + 1}] {step}
                </Text>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <View style={styles.keypadContainer}>
        <View style={styles.advancedRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {advancedKeys.map((key) => (
              <TouchableOpacity
                key={key}
                style={styles.advancedBtn}
                onPress={() => handleKeypadPress(key)}
              >
                <Text style={styles.advancedBtnText}>{key}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.numpad}>
          {numPad.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.row}>
              {row.map((btn) => (
                <TouchableOpacity
                  key={btn}
                  style={[styles.btn, btn === "C" && styles.actionBtn]}
                  onPress={() =>
                    btn === "C" ? handleClear() : handleKeypadPress(btn)
                  }
                >
                  <Text
                    style={[
                      styles.btnText,
                      btn === "C" && styles.actionBtnText,
                    ]}
                  >
                    {btn}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}

          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.btn, styles.deleteBtn]}
              onPress={handleDelete}
            >
              <Text style={styles.actionBtnText}>DEL</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.cloudBtn]}
              onPress={askWolfram}
            >
              <Text style={styles.cloudBtnText}>☁ WOLFRAM CLOUD</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000", paddingTop: 50 },
  displayContainer: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: "flex-start",
  },
  input: {
    color: "#ffffff",
    fontSize: 36,
    fontWeight: "300",
    width: "100%",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#222222",
  },
  resultText: {
    color: "#ffffff",
    fontSize: 42,
    fontWeight: "700",
    marginTop: 15,
    marginBottom: 15,
  },
  stepsContainer: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: "#222222",
    paddingTop: 15,
  },
  stepsHeader: {
    color: "#555555",
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 2,
    marginBottom: 10,
  },
  stepsList: { flex: 1 },
  stepText: {
    color: "#888888",
    fontSize: 16,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginBottom: 8,
  },

  keypadContainer: {
    paddingBottom: 30,
    paddingHorizontal: 10,
    backgroundColor: "#0a0a0a",
    borderTopWidth: 1,
    borderTopColor: "#1a1a1a",
  },
  advancedRow: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
    marginBottom: 10,
  },
  advancedBtn: {
    backgroundColor: "#1a1a1a",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginRight: 10,
  },
  advancedBtnText: { color: "#aaaaaa", fontSize: 16, fontWeight: "bold" },
  numpad: { width: "100%" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  btn: {
    flex: 1,
    backgroundColor: "#111111",
    marginHorizontal: 5,
    paddingVertical: 20,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtn: { backgroundColor: "#222222" },
  deleteBtn: { flex: 1, backgroundColor: "#222222" },
  cloudBtn: { flex: 3, backgroundColor: "#ffffff" },
  btnText: { color: "#ffffff", fontSize: 24, fontWeight: "500" },
  actionBtnText: { color: "#ff4d4d", fontSize: 20, fontWeight: "bold" },
  cloudBtnText: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
  },
});
