# -*- coding: utf-8 -*-
"""导出《离网光伏电池设备计算报告.xlsx》的全部单元格缓存值（公式结果）为 JSON。
用法：python tools/dump-excel.py <xlsx 路径> <输出 json 路径>
依赖 openpyxl（DSH 自带运行时已含）。data_only=True 取的是 Excel 保存时算好的值，
因此 tools/verify-excel.cjs 能拿它当作与页面无关的基准。"""
import sys, json, openpyxl
src, dst = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(src, data_only=True)
out = {}
for ws in wb.worksheets:
    cells = {}
    for row in ws.iter_rows():
        for c in row:
            if c.value is not None:
                cells[c.coordinate] = c.value
    out[ws.title] = cells
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=str)
print("OK sheets=%d cells=%d -> %s" % (len(out), sum(len(v) for v in out.values()), dst))
