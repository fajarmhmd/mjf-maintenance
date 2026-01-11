// [file name]: ProjectTableScreen.tsx - REVISED FINAL TOTAL
import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { getProjectTransactionsWithFallback } from "./HomeScreen";

/* ===============================
   TYPES
================================ */
type Category =
  | "Material"
  | "Kasbon"
  | "Konsumtif"
  | "Transport"
  | "Dana Tak Terduga";

type TransactionType = {
  id: string;
  type: 'pemasukan' | 'pengeluaran';
  name: string;
  nominal: string;
  keterangan?: string;
  date: string;
  projectId: string;
  projectName: string;
  timestamp: number;
  category?: Category;
  imageUrl?: string | null;
};

/* ===============================
   HELPERS
================================ */
const formatRupiah = (value: string | number) => {
  const num =
    typeof value === "number"
      ? value
      : parseInt(value.replace(/[^0-9]/g, "") || "0", 10);
  return `Rp ${num.toLocaleString("id-ID")}`;
};

const categories: Category[] = [
  "Material",
  "Kasbon",
  "Konsumtif",
  "Transport",
  "Dana Tak Terduga",
];

/* ===============================
   SCREEN
================================ */
const ProjectTableScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { projectId, projectName } = route.params;

  /* ===============================
     DATA PROCESSING - FIXED FINAL TOTAL
  ================================ */
  const {
    grouped,
    maxRows,
    totalPerCategory,
    totalPemasukan,
    totalPengeluaran,
    finalTotal,
  } = useMemo(() => {
    // Ambil transaksi proyek
    const all = getProjectTransactionsWithFallback(projectId) as TransactionType[];

    // Pisahkan pemasukan dan pengeluaran
    const pemasukan = all.filter((t) => t.type === "pemasukan");
    const pengeluaran = all.filter((t) => t.type === "pengeluaran");

    // Kelompokkan pengeluaran berdasarkan kategori
    const grouped: Record<Category, TransactionType[]> = {
      Material: [],
      Kasbon: [],
      Konsumtif: [],
      Transport: [],
      "Dana Tak Terduga": [],
    };

    pengeluaran.forEach((t) => {
      const cat = t.category as Category;
      if (cat && grouped[cat]) {
        grouped[cat].push(t);
      }
    });

    // Hitung maksimal rows untuk tabel
    const maxRows = Math.max(
      ...categories.map((c) => grouped[c].length),
      0
    );

    // Hitung total per kategori
    const totalPerCategory: Record<Category, number> = {
      Material: 0,
      Kasbon: 0,
      Konsumtif: 0,
      Transport: 0,
      "Dana Tak Terduga": 0,
    };

    categories.forEach((c) => {
      grouped[c].forEach((t) => {
        totalPerCategory[c] += parseInt(
          t.nominal.replace(/[^0-9]/g, "") || "0",
          10
        );
      });
    });

    // Hitung total pemasukan
    const totalPemasukan = pemasukan.reduce(
      (sum, t) =>
        sum +
        parseInt(t.nominal.replace(/[^0-9]/g, "") || "0", 10),
      0
    );

    // Hitung total pengeluaran (dari semua kategori)
    const totalPengeluaran = Object.values(totalPerCategory).reduce(
      (a, b) => a + b,
      0
    );

    // PERBAIKAN: Final Total = Total Pemasukan - Grand Total Pengeluaran
    const finalTotal = totalPemasukan - totalPengeluaran;

    return {
      grouped,
      maxRows,
      totalPerCategory,
      totalPemasukan,
      totalPengeluaran,
      finalTotal,
    };
  }, [projectId]);

  /* ===============================
     EXPORT PDF - FIXED FINAL TOTAL CALCULATION
  ================================ */
  const handleExportPDF = async () => {
    try {
      let rows = "";

      for (let i = 0; i < maxRows; i++) {
        rows += `<tr><td>${i + 1}</td>`;
        categories.forEach((c) => {
          const t = grouped[c][i];
          rows += `<td>${
            t
              ? `<b>${t.name}</b><br/>
                 ${formatRupiah(t.nominal)}<br/>
                 ${t.keterangan || "-"}<br/>
                 <small>${t.date}</small>`
              : ""
          }</td>`;
        });
        rows += "</tr>";
      }

      const html = `
      <html>
      <head>
        <style>
          body { font-family: Arial; font-size: 10px; }
          table { width: 100%; border-collapse: collapse; }
          th, td {
            border: 1px solid #333;
            padding: 6px;
            vertical-align: top;
          }
          th { background: #F4F6FA; }
        </style>
      </head>
      <body>
        <h3 style="text-align:center">TABEL PROJECT: ${projectName}</h3>

        <table>
          <tr>
            <th>No</th>
            ${categories.map((c) => `<th>${c}</th>`).join("")}
          </tr>
          ${rows}
          <tr>
            <th>Total</th>
            ${categories
              .map((c) => `<th>${formatRupiah(totalPerCategory[c])}</th>`)
              .join("")}
          </tr>
        </table>

        <!-- RINGKASAN PROYEK - FIXED FINAL TOTAL -->
        <table style="width:100%; margin-top:20px; border-collapse:collapse;">
          <tr>
            <td style="border:1px solid #333; padding:10px; font-size:12px;">
              <b>Total Pemasukan Proyek</b>
            </td>
            <td style="border:1px solid #333; padding:10px; font-size:12px; text-align:right;">
              <b>${formatRupiah(totalPemasukan)}</b>
            </td>
          </tr>

          <tr>
            <td style="border:1px solid #333; padding:10px; font-size:12px;">
              <b>Grand Total Pengeluaran Proyek</b>
            </td>
            <td style="border:1px solid #333; padding:10px; font-size:12px; text-align:right;">
              <b>${formatRupiah(totalPengeluaran)}</b>
            </td>
          </tr>

          <tr>
            <td style="border:2px solid #000; padding:12px; font-size:14px;">
              <b>FINAL TOTAL PROYEK</b>
            </td>
            <td style="border:2px solid #000; padding:12px; font-size:14px; text-align:right;">
              <b>${formatRupiah(finalTotal)}</b>
            </td>
          </tr>
        </table>
      </body>
      </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error) {
      console.error("Export PDF error:", error);
      Alert.alert("Gagal", "Export PDF gagal");
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tabel Project</Text>
      </View>

      <ScrollView>
        {/* ===== TABEL ===== */}
        <ScrollView horizontal>
          <View style={styles.tableWrapper}>
            {/* Header Row */}
            <View style={styles.row}>
              <Text style={[styles.headerCell, styles.noCol]}>No</Text>
              {categories.map((c) => (
                <Text key={c} style={styles.headerCell}>
                  {c}
                </Text>
              ))}
            </View>

            {/* Data Rows */}
            {Array.from({ length: maxRows }).map((_, i) => (
              <View key={i} style={styles.row}>
                <Text style={[styles.cell, styles.noCol]}>{i + 1}</Text>
                {categories.map((c) => {
                  const t = grouped[c][i];
                  return (
                    <View key={c} style={styles.cell}>
                      {t && (
                        <>
                          <Text style={styles.name}>{t.name}</Text>
                          <Text style={styles.nominal}>
                            {formatRupiah(t.nominal)}
                          </Text>
                          <Text style={styles.note}>
                            {t.keterangan || "-"}
                          </Text>
                          <Text style={styles.date}>{t.date}</Text>
                        </>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}

            {/* Total Per Kategori Row */}
            <View style={[styles.row, styles.totalRow]}>
              <Text style={[styles.cell, styles.noCol]}>Total</Text>
              {categories.map((c) => (
                <Text key={c} style={styles.cell}>
                  {formatRupiah(totalPerCategory[c])}
                </Text>
              ))}
            </View>

            {/* RINGKASAN PROYEK - FIXED FINAL TOTAL */}
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Pemasukan Proyek</Text>
              <Text style={[styles.summaryValue, { color: '#27AE60' }]}>
                {formatRupiah(totalPemasukan)}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Grand Total Pengeluaran Proyek</Text>
              <Text style={[styles.summaryValue, { color: '#E74C3C' }]}>
                {formatRupiah(totalPengeluaran)}
              </Text>
            </View>

            <View style={styles.finalRow}>
              <Text style={styles.finalLabel}>FINAL TOTAL PROYEK</Text>
              <Text style={[
                styles.finalValue,
                { color: finalTotal >= 0 ? '#27AE60' : '#E74C3C' }
              ]}>
                {formatRupiah(finalTotal)}
              </Text>
            </View>

            {/* Catatan */}
            {/* <View style={styles.noteRow}>
              <Text style={styles.noteText}>
                Final Total Proyek = Total Pemasukan - Grand Total Pengeluaran
              </Text>
            </View> */}
          </View>
        </ScrollView>

        {/* EXPORT PDF BUTTON */}
        <TouchableOpacity
          style={styles.shareBtn}
          onPress={handleExportPDF}
        >
          <Ionicons name="document-text-outline" size={18} color="#fff" />
          <Text style={styles.shareText}>Export PDF</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

export default ProjectTableScreen;

/* ===============================
   STYLES (SAMA DENGAN SALDO KAS)
================================ */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7F9FB" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 12,
    shadowOpacity: 0.06,
    shadowColor: '#000',
    backgroundColor: '#FFF',
    elevation: 4,
    shadowRadius: 10,
    borderRadius: 20,
    padding: 15,
  },
  headerTitle: { 
    fontSize: 20, 
    fontWeight: "600", 
    marginLeft: 8,
    color: "#0A0A0A"
  },

  tableWrapper: {
    marginTop: 20,
    backgroundColor: "#fff",
    margin: 16,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#DDD",
    // paddingBottom: 10,
  },

  row: { flexDirection: "row" },

  headerCell: {
    width: 180,
    padding: 8,
    fontWeight: "800",
    textAlign: "center",
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#CCC",
    backgroundColor: "#F4F6FA",
    color: "#333",
  },

  cell: {
    width: 180,
    padding: 8,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#E0E0E0",
  },

  noCol: { 
    width: 50, 
    textAlign: "center",
    fontWeight: "600",
  },

  name: { 
    fontWeight: "700", 
    fontSize: 12,
    color: "#333",
  },
  nominal: { 
    fontSize: 12, 
    color: "#E74C3C",
    fontWeight: "600",
  },
  note: { 
    fontSize: 11, 
    color: "#666",
    fontStyle: "italic",
  },
  date: { 
    fontSize: 10, 
    color: "#999" 
  },

  totalRow: { 
    backgroundColor: "#EEF1FA",
    borderBottomWidth: 2,
    borderBottomColor: "#CCC",
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  
  summaryLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#555",
    flex: 1,
  },
  
  summaryValue: {
    fontSize: 14,
    fontWeight: "700",
  },

  finalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#5C3EFF",
    padding: 12,
    // marginTop: 5,
  },
  
  finalLabel: { 
    color: "#fff", 
    fontWeight: "800",
    fontSize: 14,
  },
  
  finalValue: { 
    color: "#fff", 
    fontWeight: "800",
    fontSize: 16,
  },

  noteRow: {
    padding: 10,
    alignItems: "center",
    backgroundColor: "#F9F9F9",
    marginTop: 5,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  
  noteText: {
    fontSize: 11,
    color: "#666",
    fontStyle: "italic",
    textAlign: "center",
  },

  shareBtn: {
    alignSelf: "center",
    marginVertical: 20,
    flexDirection: "row",
    backgroundColor: "#5C3EFF",
    paddingHorizontal: 26,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  
  shareText: { 
    color: "#fff", 
    fontWeight: "700",
    fontSize: 15,
  },
});