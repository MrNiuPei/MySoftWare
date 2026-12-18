/* 自动生成，勿手改：源在 data/*.json，重跑 node tools/build-data.cjs */
window.PV_DATA = {
 "built": "2026-12-18",
 "sources": {
  "cities": {
   "file": "data/cities.json",
   "rows": 50,
   "source": "依据公开太阳辐射区划与各地月分配特征整理的典型值（非实测）",
   "caveat": "正式方案请用 PVGIS、NASA POWER 或项目地实测辐照校核后再更新本表"
  },
  "devices": {
   "file": "data/devices.json",
   "rows": 41,
   "source": "户外/道路机电设备典型功耗量级（整理值，非某一具体型号实测）",
   "caveat": "实际投标请以设备铭牌或实测功率覆盖本表"
  },
  "panels": {
   "file": "data/panels.json",
   "rows": 13,
   "source": "按主流 182/210 电池平台组件的典型电参数量级整理；βVmp/βIsc 取晶体硅典型值",
   "caveat": "下单与校核必须以厂家 datasheet 为准，本表可编辑覆盖"
  },
  "batteries": {
   "file": "data/batteries.json",
   "rows": 14,
   "source": "锂电/铅酸行业通用量级",
   "caveat": "锂电池必须配 BMS；铅酸需按 0.1C~0.2C 校验充电电流"
  },
  "inverters": {
   "file": "data/inverters.json",
   "rows": 11,
   "source": "市售常见规格档位（500/1000/1500/2000…）",
   "caveat": "峰值能力须 ≥ 计算出的 P_start，输入范围须覆盖电池组全工作电压"
  },
  "presets": {
   "file": "data/presets.json",
   "rows": 11,
   "source": "首条为《离网光伏电池设备计算报告.xlsx》示例工程（inline 负载 + 辐照覆盖），其余按智慧灯杆/交通/水利等常见工程配置整理",
   "caveat": "模板只作起点，须按实际点位清单调整"
  },
  "defaults": {
   "file": "data/defaults.json",
   "rows": 44,
   "source": "与《离网光伏电池设备计算报告.xlsx》01_输入参数 / 03_辐照修正 / 07_成本与BOM 一致；电压平台为市售成品电池常规出厂档",
   "caveat": "改这里即改全局默认，界面与模板都会跟随；辐照与单价为示例值，正式项目须按现场与询价覆盖"
  }
 },
 "data": {
  "cities": {
   "meta": {
    "name": "cities",
    "unit": "h/day（等效峰值日照小时数 = 月均总辐射 kWh/m² ÷ 当月天数）",
    "source": "依据公开太阳辐射区划与各地月分配特征整理的典型值（非实测）",
    "usage": "PSH 建议取全年最不利月份，即本表 min(monthly)；lat 同时用于给出组件安装倾角建议值",
    "caveat": "正式方案请用 PVGIS、NASA POWER 或项目地实测辐照校核后再更新本表",
    "updated": "2026-12-12"
   },
   "cities": [
    {
     "name": "北京",
     "lon": 116.41,
     "lat": 39.9,
     "region": "NC",
     "annual": 4.5,
     "pshMonthly": [
      2.91,
      3.64,
      4.61,
      5.33,
      5.82,
      5.72,
      5.09,
      5.09,
      5.09,
      4.46,
      3.39,
      2.81
     ],
     "worst": 2.81,
     "weightedAnnual": 4.5
    },
    {
     "name": "天津",
     "lon": 117.2,
     "lat": 39.13,
     "region": "NC",
     "annual": 4.4,
     "pshMonthly": [
      2.84,
      3.56,
      4.5,
      5.22,
      5.69,
      5.59,
      4.98,
      4.98,
      4.98,
      4.36,
      3.32,
      2.75
     ],
     "worst": 2.75,
     "weightedAnnual": 4.4
    },
    {
     "name": "石家庄",
     "lon": 114.51,
     "lat": 38.04,
     "region": "NC",
     "annual": 4.4,
     "pshMonthly": [
      2.84,
      3.56,
      4.5,
      5.22,
      5.69,
      5.59,
      4.98,
      4.98,
      4.98,
      4.36,
      3.32,
      2.75
     ],
     "worst": 2.75,
     "weightedAnnual": 4.4
    },
    {
     "name": "太原",
     "lon": 112.55,
     "lat": 37.87,
     "region": "NC",
     "annual": 4.6,
     "pshMonthly": [
      2.97,
      3.72,
      4.71,
      5.45,
      5.95,
      5.85,
      5.2,
      5.2,
      5.2,
      4.56,
      3.47,
      2.87
     ],
     "worst": 2.87,
     "weightedAnnual": 4.6
    },
    {
     "name": "济南",
     "lon": 117,
     "lat": 36.65,
     "region": "NC",
     "annual": 4.5,
     "pshMonthly": [
      2.91,
      3.64,
      4.61,
      5.33,
      5.82,
      5.72,
      5.09,
      5.09,
      5.09,
      4.46,
      3.39,
      2.81
     ],
     "worst": 2.81,
     "weightedAnnual": 4.5
    },
    {
     "name": "青岛",
     "lon": 120.38,
     "lat": 36.07,
     "region": "NC",
     "annual": 4.6,
     "pshMonthly": [
      2.97,
      3.72,
      4.71,
      5.45,
      5.95,
      5.85,
      5.2,
      5.2,
      5.2,
      4.56,
      3.47,
      2.87
     ],
     "worst": 2.87,
     "weightedAnnual": 4.6
    },
    {
     "name": "郑州",
     "lon": 113.63,
     "lat": 34.75,
     "region": "NC",
     "annual": 4.4,
     "pshMonthly": [
      2.84,
      3.56,
      4.5,
      5.22,
      5.69,
      5.59,
      4.98,
      4.98,
      4.98,
      4.36,
      3.32,
      2.75
     ],
     "worst": 2.75,
     "weightedAnnual": 4.4
    },
    {
     "name": "西安",
     "lon": 108.95,
     "lat": 34.34,
     "region": "NC",
     "annual": 4,
     "pshMonthly": [
      2.59,
      3.23,
      4.09,
      4.74,
      5.17,
      5.09,
      4.53,
      4.53,
      4.53,
      3.97,
      3.02,
      2.5
     ],
     "worst": 2.5,
     "weightedAnnual": 4
    },
    {
     "name": "兰州",
     "lon": 103.83,
     "lat": 36.06,
     "region": "NW",
     "annual": 5.1,
     "pshMonthly": [
      3.3,
      4,
      5.06,
      5.97,
      6.66,
      6.82,
      6.5,
      6.13,
      5.44,
      4.53,
      3.62,
      3.09
     ],
     "worst": 3.09,
     "weightedAnnual": 5.1
    },
    {
     "name": "银川",
     "lon": 106.23,
     "lat": 38.49,
     "region": "NW",
     "annual": 5.3,
     "pshMonthly": [
      3.43,
      4.15,
      5.26,
      6.2,
      6.92,
      7.09,
      6.76,
      6.37,
      5.65,
      4.71,
      3.77,
      3.21
     ],
     "worst": 3.21,
     "weightedAnnual": 5.3
    },
    {
     "name": "西宁",
     "lon": 101.78,
     "lat": 36.62,
     "region": "NW",
     "annual": 5.4,
     "pshMonthly": [
      3.5,
      4.23,
      5.36,
      6.32,
      7.06,
      7.22,
      6.89,
      6.49,
      5.76,
      4.8,
      3.84,
      3.27
     ],
     "worst": 3.27,
     "weightedAnnual": 5.4
    },
    {
     "name": "敦煌",
     "lon": 94.66,
     "lat": 40.14,
     "region": "NW",
     "annual": 5.6,
     "pshMonthly": [
      3.63,
      4.39,
      5.56,
      6.56,
      7.32,
      7.49,
      7.14,
      6.73,
      5.97,
      4.98,
      3.98,
      3.39
     ],
     "worst": 3.39,
     "weightedAnnual": 5.6
    },
    {
     "name": "乌鲁木齐",
     "lon": 87.62,
     "lat": 43.83,
     "region": "NW",
     "annual": 4.7,
     "pshMonthly": [
      3.05,
      3.68,
      4.67,
      5.5,
      6.14,
      6.29,
      5.99,
      5.65,
      5.01,
      4.18,
      3.34,
      2.85
     ],
     "worst": 2.85,
     "weightedAnnual": 4.7
    },
    {
     "name": "呼和浩特",
     "lon": 111.75,
     "lat": 40.84,
     "region": "NW",
     "annual": 4.9,
     "pshMonthly": [
      3.18,
      3.84,
      4.87,
      5.74,
      6.4,
      6.56,
      6.25,
      5.89,
      5.22,
      4.35,
      3.48,
      2.97
     ],
     "worst": 2.97,
     "weightedAnnual": 4.9
    },
    {
     "name": "哈尔滨",
     "lon": 126.53,
     "lat": 45.8,
     "region": "NC",
     "annual": 4,
     "pshMonthly": [
      2.59,
      3.23,
      4.09,
      4.74,
      5.17,
      5.09,
      4.53,
      4.53,
      4.53,
      3.97,
      3.02,
      2.5
     ],
     "worst": 2.5,
     "weightedAnnual": 4
    },
    {
     "name": "长春",
     "lon": 125.32,
     "lat": 43.82,
     "region": "NC",
     "annual": 4.1,
     "pshMonthly": [
      2.65,
      3.31,
      4.2,
      4.86,
      5.3,
      5.21,
      4.64,
      4.64,
      4.64,
      4.06,
      3.09,
      2.56
     ],
     "worst": 2.56,
     "weightedAnnual": 4.1
    },
    {
     "name": "沈阳",
     "lon": 123.43,
     "lat": 41.8,
     "region": "NC",
     "annual": 4.3,
     "pshMonthly": [
      2.78,
      3.47,
      4.4,
      5.1,
      5.56,
      5.47,
      4.86,
      4.86,
      4.86,
      4.26,
      3.24,
      2.69
     ],
     "worst": 2.69,
     "weightedAnnual": 4.3
    },
    {
     "name": "大连",
     "lon": 121.62,
     "lat": 38.91,
     "region": "NC",
     "annual": 4.4,
     "pshMonthly": [
      2.84,
      3.56,
      4.5,
      5.22,
      5.69,
      5.59,
      4.98,
      4.98,
      4.98,
      4.36,
      3.32,
      2.75
     ],
     "worst": 2.75,
     "weightedAnnual": 4.4
    },
    {
     "name": "上海",
     "lon": 121.47,
     "lat": 31.23,
     "region": "YRD",
     "annual": 4,
     "pshMonthly": [
      2.44,
      3.02,
      3.77,
      4.44,
      4.79,
      3.64,
      5.32,
      5.41,
      4.88,
      4.44,
      3.19,
      2.57
     ],
     "worst": 2.44,
     "weightedAnnual": 4
    },
    {
     "name": "南京",
     "lon": 118.8,
     "lat": 32.06,
     "region": "YRD",
     "annual": 4.1,
     "pshMonthly": [
      2.5,
      3.09,
      3.86,
      4.55,
      4.91,
      3.73,
      5.46,
      5.55,
      5,
      4.55,
      3.27,
      2.64
     ],
     "worst": 2.5,
     "weightedAnnual": 4.1
    },
    {
     "name": "苏州",
     "lon": 120.62,
     "lat": 31.3,
     "region": "YRD",
     "annual": 4,
     "pshMonthly": [
      2.44,
      3.02,
      3.77,
      4.44,
      4.79,
      3.64,
      5.32,
      5.41,
      4.88,
      4.44,
      3.19,
      2.57
     ],
     "worst": 2.44,
     "weightedAnnual": 4
    },
    {
     "name": "杭州",
     "lon": 120.15,
     "lat": 30.27,
     "region": "YRD",
     "annual": 3.9,
     "pshMonthly": [
      2.38,
      2.94,
      3.68,
      4.33,
      4.67,
      3.55,
      5.19,
      5.28,
      4.76,
      4.33,
      3.11,
      2.51
     ],
     "worst": 2.38,
     "weightedAnnual": 3.9
    },
    {
     "name": "宁波",
     "lon": 121.55,
     "lat": 29.87,
     "region": "YRD",
     "annual": 4,
     "pshMonthly": [
      2.44,
      3.02,
      3.77,
      4.44,
      4.79,
      3.64,
      5.32,
      5.41,
      4.88,
      4.44,
      3.19,
      2.57
     ],
     "worst": 2.44,
     "weightedAnnual": 4
    },
    {
     "name": "合肥",
     "lon": 117.28,
     "lat": 31.86,
     "region": "YRD",
     "annual": 4,
     "pshMonthly": [
      2.44,
      3.02,
      3.77,
      4.44,
      4.79,
      3.64,
      5.32,
      5.41,
      4.88,
      4.44,
      3.19,
      2.57
     ],
     "worst": 2.44,
     "weightedAnnual": 4
    },
    {
     "name": "武汉",
     "lon": 114.31,
     "lat": 30.59,
     "region": "YRD",
     "annual": 3.9,
     "pshMonthly": [
      2.38,
      2.94,
      3.68,
      4.33,
      4.67,
      3.55,
      5.19,
      5.28,
      4.76,
      4.33,
      3.11,
      2.51
     ],
     "worst": 2.38,
     "weightedAnnual": 3.9
    },
    {
     "name": "南昌",
     "lon": 115.86,
     "lat": 28.68,
     "region": "YRD",
     "annual": 4,
     "pshMonthly": [
      2.44,
      3.02,
      3.77,
      4.44,
      4.79,
      3.64,
      5.32,
      5.41,
      4.88,
      4.44,
      3.19,
      2.57
     ],
     "worst": 2.44,
     "weightedAnnual": 4
    },
    {
     "name": "长沙",
     "lon": 112.94,
     "lat": 28.23,
     "region": "YRD",
     "annual": 3.7,
     "pshMonthly": [
      2.26,
      2.79,
      3.49,
      4.1,
      4.43,
      3.36,
      4.92,
      5.01,
      4.51,
      4.1,
      2.95,
      2.38
     ],
     "worst": 2.26,
     "weightedAnnual": 3.7
    },
    {
     "name": "温州",
     "lon": 120.7,
     "lat": 28,
     "region": "YRD",
     "annual": 3.9,
     "pshMonthly": [
      2.38,
      2.94,
      3.68,
      4.33,
      4.67,
      3.55,
      5.19,
      5.28,
      4.76,
      4.33,
      3.11,
      2.51
     ],
     "worst": 2.38,
     "weightedAnnual": 3.9
    },
    {
     "name": "赣州",
     "lon": 114.93,
     "lat": 25.85,
     "region": "YRD",
     "annual": 4,
     "pshMonthly": [
      2.44,
      3.02,
      3.77,
      4.44,
      4.79,
      3.64,
      5.32,
      5.41,
      4.88,
      4.44,
      3.19,
      2.57
     ],
     "worst": 2.44,
     "weightedAnnual": 4
    },
    {
     "name": "宜昌",
     "lon": 111.29,
     "lat": 30.69,
     "region": "YRD",
     "annual": 3.6,
     "pshMonthly": [
      2.2,
      2.71,
      3.39,
      3.99,
      4.31,
      3.27,
      4.79,
      4.87,
      4.39,
      3.99,
      2.87,
      2.32
     ],
     "worst": 2.2,
     "weightedAnnual": 3.6
    },
    {
     "name": "广州",
     "lon": 113.26,
     "lat": 23.13,
     "region": "SCB",
     "annual": 4.2,
     "pshMonthly": [
      2.99,
      3.3,
      3.88,
      4.4,
      4.62,
      4.18,
      4.84,
      4.93,
      4.62,
      4.84,
      4.18,
      3.52
     ],
     "worst": 2.99,
     "weightedAnnual": 4.2
    },
    {
     "name": "深圳",
     "lon": 114.06,
     "lat": 22.55,
     "region": "SCB",
     "annual": 4.1,
     "pshMonthly": [
      2.92,
      3.22,
      3.78,
      4.3,
      4.51,
      4.08,
      4.73,
      4.81,
      4.51,
      4.73,
      4.08,
      3.44
     ],
     "worst": 2.92,
     "weightedAnnual": 4.1
    },
    {
     "name": "佛山",
     "lon": 113.12,
     "lat": 23.02,
     "region": "SCB",
     "annual": 4.2,
     "pshMonthly": [
      2.99,
      3.3,
      3.88,
      4.4,
      4.62,
      4.18,
      4.84,
      4.93,
      4.62,
      4.84,
      4.18,
      3.52
     ],
     "worst": 2.99,
     "weightedAnnual": 4.2
    },
    {
     "name": "东莞",
     "lon": 113.75,
     "lat": 23.02,
     "region": "SCB",
     "annual": 4.1,
     "pshMonthly": [
      2.92,
      3.22,
      3.78,
      4.3,
      4.51,
      4.08,
      4.73,
      4.81,
      4.51,
      4.73,
      4.08,
      3.44
     ],
     "worst": 2.92,
     "weightedAnnual": 4.1
    },
    {
     "name": "珠海",
     "lon": 113.55,
     "lat": 22.27,
     "region": "SCB",
     "annual": 4.3,
     "pshMonthly": [
      3.07,
      3.38,
      3.97,
      4.51,
      4.73,
      4.28,
      4.96,
      5.05,
      4.73,
      4.96,
      4.28,
      3.61
     ],
     "worst": 3.07,
     "weightedAnnual": 4.3
    },
    {
     "name": "汕头",
     "lon": 116.68,
     "lat": 23.35,
     "region": "SCB",
     "annual": 4.3,
     "pshMonthly": [
      3.07,
      3.38,
      3.97,
      4.51,
      4.73,
      4.28,
      4.96,
      5.05,
      4.73,
      4.96,
      4.28,
      3.61
     ],
     "worst": 3.07,
     "weightedAnnual": 4.3
    },
    {
     "name": "湛江",
     "lon": 110.4,
     "lat": 21.27,
     "region": "SCB",
     "annual": 4.6,
     "pshMonthly": [
      3.28,
      3.62,
      4.24,
      4.82,
      5.06,
      4.58,
      5.31,
      5.4,
      5.06,
      5.31,
      4.58,
      3.86
     ],
     "worst": 3.28,
     "weightedAnnual": 4.6
    },
    {
     "name": "海口",
     "lon": 110.2,
     "lat": 20.04,
     "region": "SCB",
     "annual": 4.6,
     "pshMonthly": [
      3.28,
      3.62,
      4.24,
      4.82,
      5.06,
      4.58,
      5.31,
      5.4,
      5.06,
      5.31,
      4.58,
      3.86
     ],
     "worst": 3.28,
     "weightedAnnual": 4.6
    },
    {
     "name": "三亚",
     "lon": 109.51,
     "lat": 18.25,
     "region": "SCB",
     "annual": 5.2,
     "pshMonthly": [
      3.71,
      4.09,
      4.8,
      5.45,
      5.72,
      5.18,
      6,
      6.11,
      5.72,
      6,
      5.18,
      4.36
     ],
     "worst": 3.71,
     "weightedAnnual": 5.2
    },
    {
     "name": "南宁",
     "lon": 108.37,
     "lat": 22.82,
     "region": "SCB",
     "annual": 4.3,
     "pshMonthly": [
      3.07,
      3.38,
      3.97,
      4.51,
      4.73,
      4.28,
      4.96,
      5.05,
      4.73,
      4.96,
      4.28,
      3.61
     ],
     "worst": 3.07,
     "weightedAnnual": 4.3
    },
    {
     "name": "桂林",
     "lon": 110.29,
     "lat": 25.27,
     "region": "SCB",
     "annual": 3.8,
     "pshMonthly": [
      2.71,
      2.99,
      3.51,
      3.98,
      4.18,
      3.78,
      4.38,
      4.46,
      4.18,
      4.38,
      3.78,
      3.19
     ],
     "worst": 2.71,
     "weightedAnnual": 3.8
    },
    {
     "name": "柳州",
     "lon": 109.43,
     "lat": 24.33,
     "region": "SCB",
     "annual": 3.7,
     "pshMonthly": [
      2.64,
      2.91,
      3.41,
      3.88,
      4.07,
      3.69,
      4.27,
      4.34,
      4.07,
      4.27,
      3.69,
      3.1
     ],
     "worst": 2.64,
     "weightedAnnual": 3.7
    },
    {
     "name": "福州",
     "lon": 119.3,
     "lat": 26.08,
     "region": "SCB",
     "annual": 4.1,
     "pshMonthly": [
      2.92,
      3.22,
      3.78,
      4.3,
      4.51,
      4.08,
      4.73,
      4.81,
      4.51,
      4.73,
      4.08,
      3.44
     ],
     "worst": 2.92,
     "weightedAnnual": 4.1
    },
    {
     "name": "厦门",
     "lon": 118.09,
     "lat": 24.48,
     "region": "SCB",
     "annual": 4.4,
     "pshMonthly": [
      3.14,
      3.46,
      4.06,
      4.61,
      4.84,
      4.38,
      5.07,
      5.17,
      4.84,
      5.07,
      4.38,
      3.69
     ],
     "worst": 3.14,
     "weightedAnnual": 4.4
    },
    {
     "name": "昆明",
     "lon": 102.83,
     "lat": 24.88,
     "region": "YGP",
     "annual": 4.9,
     "pshMonthly": [
      4.68,
      5.2,
      5.72,
      5.82,
      5.46,
      4.42,
      4.16,
      4.26,
      4.42,
      5.2,
      4.94,
      4.57
     ],
     "worst": 4.16,
     "weightedAnnual": 4.9
    },
    {
     "name": "贵阳",
     "lon": 106.63,
     "lat": 26.65,
     "region": "YGP",
     "annual": 3,
     "pshMonthly": [
      2.86,
      3.18,
      3.5,
      3.56,
      3.34,
      2.7,
      2.55,
      2.61,
      2.7,
      3.18,
      3.02,
      2.8
     ],
     "worst": 2.55,
     "weightedAnnual": 3
    },
    {
     "name": "成都",
     "lon": 104.07,
     "lat": 30.57,
     "region": "SCP",
     "annual": 3.1,
     "pshMonthly": [
      1.73,
      2.26,
      3.09,
      3.7,
      4.12,
      3.7,
      4.32,
      4.53,
      3.29,
      2.68,
      2.06,
      1.65
     ],
     "worst": 1.65,
     "weightedAnnual": 3.1
    },
    {
     "name": "重庆",
     "lon": 106.55,
     "lat": 29.56,
     "region": "SCP",
     "annual": 3,
     "pshMonthly": [
      1.67,
      2.19,
      2.99,
      3.59,
      3.98,
      3.59,
      4.18,
      4.38,
      3.19,
      2.59,
      1.99,
      1.59
     ],
     "worst": 1.59,
     "weightedAnnual": 3
    },
    {
     "name": "拉萨",
     "lon": 91.14,
     "lat": 29.65,
     "region": "QT",
     "annual": 6.4,
     "pshMonthly": [
      5.28,
      5.93,
      6.96,
      7.41,
      7.22,
      6.44,
      6.12,
      6.12,
      6.57,
      6.96,
      6.31,
      5.48
     ],
     "worst": 5.28,
     "weightedAnnual": 6.4
    },
    {
     "name": "格尔木",
     "lon": 94.9,
     "lat": 36.4,
     "region": "QT",
     "annual": 6,
     "pshMonthly": [
      4.95,
      5.56,
      6.52,
      6.95,
      6.76,
      6.04,
      5.74,
      5.74,
      6.16,
      6.52,
      5.92,
      5.13
     ],
     "worst": 4.95,
     "weightedAnnual": 6
    }
   ]
  },
  "devices": {
   "meta": {
    "name": "devices",
    "unit": "功率 W、日使用时长 h/天",
    "source": "户外/道路机电设备典型功耗量级（整理值，非某一具体型号实测）",
    "caveat": "实际投标请以设备铭牌或实测功率覆盖本表",
    "updated": "2026-12-12",
    "usage": "插入时按行的交/直制式取默认电压：AC → 交流输出电压，DC → 系统直流电压"
   },
   "items": [
    {
     "id": "cam_dome",
     "name": "球机（云台摄像机）",
     "cat": "视频监控",
     "watt": 60,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "含云台与红外，24 h 值守"
    },
    {
     "id": "cam_bullet",
     "name": "枪机（固定摄像机）",
     "cat": "视频监控",
     "watt": 15,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "24 小时连续监控"
    },
    {
     "id": "cam_mini",
     "name": "半球/微型摄像机",
     "cat": "视频监控",
     "watt": 10,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "室内或灯杆下视"
    },
    {
     "id": "cam_ai",
     "name": "AI 抓拍相机",
     "cat": "视频监控",
     "watt": 45,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "带边缘算法，功耗高于普通枪机"
    },
    {
     "id": "cam pano",
     "name": "全景/多目相机",
     "cat": "视频监控",
     "watt": 30,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "ir_fill",
     "name": "红外补光灯",
     "cat": "视频监控",
     "watt": 20,
     "hours": 12,
     "ac": false,
     "inductive": false,
     "note": "夜间随相机启动"
    },
    {
     "id": "wht_fill",
     "name": "白光补光灯",
     "cat": "视频监控",
     "watt": 60,
     "hours": 6,
     "ac": false,
     "inductive": false,
     "note": "抓拍联动，短时大功率"
    },
    {
     "id": "rt_4g",
     "name": "4G 工业路由器",
     "cat": "通信传输",
     "watt": 12,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "24 小时在线"
    },
    {
     "id": "rt_5g",
     "name": "5G CPE/路由器",
     "cat": "通信传输",
     "watt": 25,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "5G 模组峰值更高"
    },
    {
     "id": "sw_8",
     "name": "工业交换机 8 口",
     "cat": "通信传输",
     "watt": 20,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "sw_poe",
     "name": "PoE 交换机（带受电）",
     "cat": "通信传输",
     "watt": 60,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "按 PoE 预算取值"
    },
    {
     "id": "fiber",
     "name": "光纤收发器",
     "cat": "通信传输",
     "watt": 6,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "bridge",
     "name": "无线网桥",
     "cat": "通信传输",
     "watt": 15,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "lora",
     "name": "LoRa/NB 基站",
     "cat": "通信传输",
     "watt": 18,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "mesh",
     "name": "自组网电台",
     "cat": "通信传输",
     "watt": 30,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "发射瞬间更高，需按峰值校核"
    },
    {
     "id": "radar",
     "name": "毫米波雷达检测器",
     "cat": "交通感知",
     "watt": 25,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "loop",
     "name": "地磁/线圈检测器",
     "cat": "交通感知",
     "watt": 3,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "lane_led",
     "name": "LED 车道指示器",
     "cat": "交通设施",
     "watt": 40,
     "hours": 12,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "vms",
     "name": "可变信息标志（诱导屏）",
     "cat": "交通设施",
     "watt": 300,
     "hours": 12,
     "ac": true,
     "inductive": false,
     "note": "屏体大面积，按亮度差异极大"
    },
    {
     "id": "flash",
     "name": "电子警察频闪灯",
     "cat": "交通设施",
     "watt": 80,
     "hours": 12,
     "ac": false,
     "inductive": false,
     "note": "短时冲击大，需校核峰值"
    },
    {
     "id": "signal_ctrl",
     "name": "信号控制机",
     "cat": "交通设施",
     "watt": 60,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "barrier",
     "name": "道闸主机",
     "cat": "交通设施",
     "watt": 120,
     "hours": 2,
     "ac": false,
     "inductive": true,
     "note": "电机类，启动 3~7 倍"
    },
    {
     "id": "led_street",
     "name": "LED 路灯",
     "cat": "照明",
     "watt": 30,
     "hours": 12,
     "ac": false,
     "inductive": false,
     "note": "夜间照明，可按调光曲线降低"
    },
    {
     "id": "led_garden",
     "name": "LED 庭院/景观灯",
     "cat": "照明",
     "watt": 20,
     "hours": 12,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "led_tunnel",
     "name": "隧道/下通道灯",
     "cat": "照明",
     "watt": 60,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "常亮"
    },
    {
     "id": "pole_light",
     "name": "灯杆亮化/装饰灯带",
     "cat": "照明",
     "watt": 15,
     "hours": 8,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "wx_station",
     "name": "一体化气象站",
     "cat": "环境监测",
     "watt": 8,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "aqi",
     "name": "空气质量/扬尘噪声监测",
     "cat": "环境监测",
     "watt": 25,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "含风扇采样"
    },
    {
     "id": "water_q",
     "name": "水质多参数监测仪",
     "cat": "水利农业",
     "watt": 15,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "water_l",
     "name": "液位/水位计",
     "cat": "水利农业",
     "watt": 5,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "pest_lamp",
     "name": "虫情测报灯",
     "cat": "水利农业",
     "watt": 60,
     "hours": 10,
     "ac": true,
     "inductive": false,
     "note": "夜间诱虫，含加热"
    },
    {
     "id": "fire_cam",
     "name": "烟火识别摄像机",
     "cat": "林草防火",
     "watt": 30,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "speaker",
     "name": "IP 音柱/广播",
     "cat": "交互发布",
     "watt": 40,
     "hours": 8,
     "ac": false,
     "inductive": false,
     "note": ""
    },
    {
     "id": "screen_55",
     "name": "55 寸户外显示屏",
     "cat": "交互发布",
     "watt": 150,
     "hours": 10,
     "ac": true,
     "inductive": false,
     "note": ""
    },
    {
     "id": "access",
     "name": "门禁/报警主机",
     "cat": "安防",
     "watt": 30,
     "hours": 24,
     "ac": false,
     "inductive": false,
     "note": "24 小时"
    },
    {
     "id": "heater",
     "name": "机柜加热/除雾器",
     "cat": "环境控制",
     "watt": 50,
     "hours": 6,
     "ac": false,
     "inductive": false,
     "note": "低温季节短时大功率"
    },
    {
     "id": "fan",
     "name": "机柜散热风扇",
     "cat": "环境控制",
     "watt": 20,
     "hours": 8,
     "ac": false,
     "inductive": true,
     "note": "高温时段"
    },
    {
     "id": "pc",
     "name": "台式电脑（值守岗亭）",
     "cat": "办公值守",
     "watt": 150,
     "hours": 6,
     "ac": true,
     "inductive": false,
     "note": "白天工作"
    },
    {
     "id": "monitor",
     "name": "显示器",
     "cat": "办公值守",
     "watt": 45,
     "hours": 8,
     "ac": true,
     "inductive": false,
     "note": "白天值班"
    },
    {
     "id": "fridge",
     "name": "小型冰箱（值守）",
     "cat": "办公值守",
     "watt": 90,
     "hours": 8,
     "ac": true,
     "inductive": true,
     "note": "压缩机启动 3~5 倍"
    },
    {
     "id": "spare",
     "name": "预留/杂项余量",
     "cat": "其它",
     "watt": 0,
     "hours": 0,
     "ac": false,
     "inductive": false,
     "note": "按主负载 10% 预留时可改为具体功率"
    }
   ]
  },
  "panels": {
   "meta": {
    "name": "panels",
    "unit": "P Wp，V_oc/V_mp V，I_mp/I_sc A，温度系数 %/℃",
    "source": "按主流 182/210 电池平台组件的典型电参数量级整理；βVmp/βIsc 取晶体硅典型值",
    "caveat": "下单与校核必须以厂家 datasheet 为准，本表可编辑覆盖",
    "updated": "2026-12-12"
   },
   "items": [
    {
     "id": "pv100",
     "name": "100 W 单晶（12 V 小系统）",
     "p": 100,
     "voc": 21.6,
     "vmp": 17.4,
     "imp": 5.75,
     "isc": 6.4,
     "vocTempCoefPct": -0.29,
     "note": "灯杆小微系统、传感器节点",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv200",
     "name": "200 W 单晶",
     "p": 200,
     "voc": 24.2,
     "vmp": 20.1,
     "imp": 9.95,
     "isc": 10.9,
     "vocTempCoefPct": -0.29,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv300",
     "name": "300 W 单晶",
     "p": 300,
     "voc": 36.8,
     "vmp": 30.4,
     "imp": 9.87,
     "isc": 10.5,
     "vocTempCoefPct": -0.29,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv400",
     "name": "400 W 双面",
     "p": 400,
     "voc": 41.3,
     "vmp": 34.7,
     "imp": 11.53,
     "isc": 12.2,
     "vocTempCoefPct": -0.27,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv450",
     "name": "450 W（144 半片）",
     "p": 450,
     "voc": 49.5,
     "vmp": 41.5,
     "imp": 10.85,
     "isc": 11.5,
     "vocTempCoefPct": -0.27,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv500",
     "name": "500 W（144 半片）",
     "p": 500,
     "voc": 49.6,
     "vmp": 41.7,
     "imp": 11.99,
     "isc": 12.7,
     "vocTempCoefPct": -0.27,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv550",
     "name": "550 W（144 半片，本工程默认）",
     "p": 550,
     "voc": 49.9,
     "vmp": 41.9,
     "imp": 13.1,
     "isc": 13.9,
     "vocTempCoefPct": -0.25,
     "note": "取自「太阳能发电计算器.xlsx」原始取值",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv585",
     "name": "585 W（144 半片）",
     "p": 585,
     "voc": 51.5,
     "vmp": 43.6,
     "imp": 13.42,
     "isc": 14.2,
     "vocTempCoefPct": -0.25,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv600",
     "name": "600 W（210 平台）",
     "p": 600,
     "voc": 49.5,
     "vmp": 41.7,
     "imp": 14.39,
     "isc": 15.4,
     "vocTempCoefPct": -0.25,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv620",
     "name": "620 W（210 平台）",
     "p": 620,
     "voc": 52,
     "vmp": 44,
     "imp": 14.1,
     "isc": 15.2,
     "vocTempCoefPct": -0.25,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv670",
     "name": "670 W（210 大板）",
     "p": 670,
     "voc": 58,
     "vmp": 49,
     "imp": 13.68,
     "isc": 15,
     "vocTempCoefPct": -0.25,
     "note": "尺寸大，注意灯杆/支架风载与可用面积",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv700",
     "name": "700 W（210 大板）",
     "p": 700,
     "voc": 59.5,
     "vmp": 50.5,
     "imp": 13.86,
     "isc": 15.3,
     "vocTempCoefPct": -0.25,
     "note": "",
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05
    },
    {
     "id": "pv550rp",
     "name": "550 W 单晶",
     "p": 550,
     "voc": 49.8,
     "vmp": 41.9,
     "imp": 13.1,
     "isc": 14,
     "vocTempCoefPct": -0.28,
     "vmpTempCoefPct": -0.35,
     "iscTempCoefPct": 0.05,
     "note": "取自《离网光伏电池设备计算报告.xlsx》01 表组件参数（550 Wp / Voc 49.8 / Vmp 41.9 / Isc 14 / Imp 13.1）"
    }
   ]
  },
  "batteries": {
   "meta": {
    "name": "batteries",
    "unit": "V 标称电压，Ah 容量，DoD 建议放电深度，循环寿命次",
    "source": "锂电/铅酸行业通用量级",
    "caveat": "锂电池必须配 BMS；铅酸需按 0.1C~0.2C 校验充电电流",
    "updated": "2026-12-11"
   },
   "items": [
    {
     "id": "lfp_cell50",
     "name": "磷酸铁锂单体 3.2 V/50 Ah",
     "chem": "LiFePO4",
     "vNom": 3.2,
     "ah": 50,
     "dodRecommend": 0.9,
     "cycleLife": 3000,
     "note": ""
    },
    {
     "id": "lfp_cell100",
     "name": "磷酸铁锂单体 3.2 V/100 Ah",
     "chem": "LiFePO4",
     "vNom": 3.2,
     "ah": 100,
     "dodRecommend": 0.9,
     "cycleLife": 3000,
     "note": "本工程默认单体"
    },
    {
     "id": "lfp_cell120",
     "name": "磷酸铁锂单体 3.2 V/120 Ah",
     "chem": "LiFePO4",
     "vNom": 3.2,
     "ah": 120,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": ""
    },
    {
     "id": "lfp_cell280",
     "name": "磷酸铁锂单体 3.2 V/280 Ah",
     "chem": "LiFePO4",
     "vNom": 3.2,
     "ah": 280,
     "dodRecommend": 0.9,
     "cycleLife": 4000,
     "note": "储能柜常用"
    },
    {
     "id": "lfp_cell314",
     "name": "磷酸铁锂单体 3.2 V/314 Ah",
     "chem": "LiFePO4",
     "vNom": 3.2,
     "ah": 314,
     "dodRecommend": 0.9,
     "cycleLife": 4000,
     "note": ""
    },
    {
     "id": "lfp_12v100",
     "name": "磷酸铁锂 12 V/100 Ah 模组",
     "chem": "LiFePO4",
     "vNom": 12.8,
     "ah": 100,
     "dodRecommend": 0.9,
     "cycleLife": 3000,
     "note": "4S 内置 BMS"
    },
    {
     "id": "lfp_24v100",
     "name": "磷酸铁锂 24 V/100 Ah 模组",
     "chem": "LiFePO4",
     "vNom": 25.6,
     "ah": 100,
     "dodRecommend": 0.9,
     "cycleLife": 3000,
     "note": "8S"
    },
    {
     "id": "lfp_48v100",
     "name": "磷酸铁锂 48 V(51.2 V)/100 Ah 模组",
     "chem": "LiFePO4",
     "vNom": 51.2,
     "ah": 100,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": "16S，48 V 系统标准配置"
    },
    {
     "id": "lfp_48v200",
     "name": "磷酸铁锂 48 V(51.2 V)/200 Ah 模组",
     "chem": "LiFePO4",
     "vNom": 51.2,
     "ah": 200,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": ""
    },
    {
     "id": "na_48v100",
     "name": "钠离子 48 V/100 Ah 模组",
     "chem": "Na-ion",
     "vNom": 51.2,
     "ah": 100,
     "dodRecommend": 0.9,
     "cycleLife": 2500,
     "note": "低温表现优于锂电，供应链尚在爬坡"
    },
    {
     "id": "gel_12v38",
     "name": "胶体电池 12 V/38 Ah",
     "chem": "Lead-acid",
     "vNom": 12,
     "ah": 38,
     "dodRecommend": 0.5,
     "cycleLife": 800,
     "note": "小功率节点"
    },
    {
     "id": "gel_12v100",
     "name": "胶体电池 12 V/100 Ah",
     "chem": "Lead-acid",
     "vNom": 12,
     "ah": 100,
     "dodRecommend": 0.5,
     "cycleLife": 1000,
     "note": ""
    },
    {
     "id": "gel_12v200",
     "name": "胶体电池 12 V/200 Ah",
     "chem": "Lead-acid",
     "vNom": 12,
     "ah": 200,
     "dodRecommend": 0.5,
     "cycleLife": 1200,
     "note": ""
    },
    {
     "id": "lead_2v",
     "name": "铅酸单体 2 V/200 Ah",
     "chem": "Lead-acid",
     "vNom": 2,
     "ah": 200,
     "dodRecommend": 0.5,
     "cycleLife": 1200,
     "note": "串联成 24/48 V 电池组"
    }
   ]
  },
  "inverters": {
   "meta": {
    "name": "inverters",
    "unit": "W 额定持续功率，V 直流输入，surgeFactor 峰值倍数",
    "source": "市售常见规格档位（500/1000/1500/2000…）",
    "caveat": "峰值能力须 ≥ 计算出的 P_start，输入范围须覆盖电池组全工作电压",
    "updated": "2026-12-11"
   },
   "items": [
    {
     "id": "inv300_12",
     "name": "300 W 纯正弦 12 V",
     "w": 300,
     "vNom": 12,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv500_12",
     "name": "500 W 纯正弦 12 V",
     "w": 500,
     "vNom": 12,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv600_24",
     "name": "600 W 纯正弦 24 V",
     "w": 600,
     "vNom": 24,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv1000_24",
     "name": "1000 W 纯正弦 24 V",
     "w": 1000,
     "vNom": 24,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv1000_48",
     "name": "1000 W 纯正弦 48 V",
     "w": 1000,
     "vNom": 48,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv1500_48",
     "name": "1500 W 纯正弦 48 V",
     "w": 1500,
     "vNom": 48,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv2000_48",
     "name": "2000 W 纯正弦 48 V",
     "w": 2000,
     "vNom": 48,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv3000_48",
     "name": "3000 W 纯正弦 48 V",
     "w": 3000,
     "vNom": 48,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv4000_48",
     "name": "4000 W 纯正弦 48 V",
     "w": 4000,
     "vNom": 48,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv6000_48",
     "name": "6000 W 纯正弦 48 V",
     "w": 6000,
     "vNom": 48,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": ""
    },
    {
     "id": "inv_mod3000_48",
     "name": "3000 W 离网并机逆变充电一体机 48 V",
     "w": 3000,
     "vNom": 48,
     "surgeFactor": 2,
     "wave": "纯正弦",
     "note": "带市电互补/充电，灯杆柜内常用"
    }
   ]
  },
  "presets": {
   "meta": {
    "name": "presets",
    "unit": "loads.ref 指向 devices.json 的 id；无 ref 的行按 inline 定义；params 覆盖 defaults.json；ghi/tilf 覆盖辐照表",
    "source": "首条为《离网光伏电池设备计算报告.xlsx》示例工程（inline 负载 + 辐照覆盖），其余按智慧灯杆/交通/水利等常见工程配置整理",
    "caveat": "模板只作起点，须按实际点位清单调整",
    "updated": "2026-12-12"
   },
   "items": [
    {
     "id": "report_offgrid",
     "name": "智慧驿站 / 道路监测站",
     "desc": "《离网光伏电池设备计算报告.xlsx》示例工程：10 项交流负载 + 上海 30° 倾角 + 51.2 V 铁锂",
     "city": "上海",
     "module": "pv550rp",
     "ghi": [
      2.2,
      2.8,
      3.4,
      4.2,
      4.7,
      4.5,
      5,
      4.8,
      4,
      3.3,
      2.5,
      2.1
     ],
     "tilf": [
      1.3,
      1.22,
      1.1,
      1,
      0.92,
      0.88,
      0.9,
      0.95,
      1.03,
      1.15,
      1.26,
      1.32
     ],
     "params": {
      "vSys": 48,
      "vAc": 220,
      "kSim": 0.8,
      "etaInv": 0.92,
      "etaWire": 0.97,
      "kMargin": 1.2,
      "kSurge": 2,
      "cosPhi": 0.95,
      "tilt": 30,
      "azimuth": 0,
      "tMax": 40,
      "tMin": -10,
      "dTemp": 25,
      "fDust": 0.95,
      "fWeak": 0.9,
      "fMppt": 0.98,
      "fDcLine": 0.98,
      "fCharge": 0.95,
      "nDay": 3,
      "dod": 0.8,
      "fBatt": 0.95,
      "fTemp": 0.9,
      "vMod": 51.2,
      "cMod": 100,
      "cRateChg": 0.5,
      "cRateDis": 1,
      "battChem": "LiFePO4",
      "vMpptMax": 150,
      "vMpptMin": 60,
      "iCtrl": 60,
      "kCtrl": 1.25,
      "pInv": 3000,
      "kInvSurge": 2,
      "kInvP": 1.2,
      "lDc": 20,
      "uDrop": 0.03,
      "kCond": 56,
      "kGenMin": 1,
      "nSeries": 0
     },
     "loads": [
      {
       "name": "LED 照明灯具",
       "cat": "照明",
       "watt": 60,
       "qty": 8,
       "hours": 10,
       "sim": 1,
       "note": "夜间 10 h 全开",
       "ac": true,
       "volt": 220
      },
      {
       "name": "网络摄像机",
       "cat": "安防监控",
       "watt": 15,
       "qty": 4,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "volt": 220
      },
      {
       "name": "工业交换机 / 路由器",
       "cat": "通信",
       "watt": 12,
       "qty": 1,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "volt": 220
      },
      {
       "name": "5G CPE / 无线回传",
       "cat": "通信",
       "watt": 25,
       "qty": 1,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "volt": 220
      },
      {
       "name": "环境 / 气象传感器",
       "cat": "监测",
       "watt": 5,
       "qty": 2,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "volt": 220
      },
      {
       "name": "信息发布显示屏",
       "cat": "展示",
       "watt": 80,
       "qty": 1,
       "hours": 8,
       "sim": 0.8,
       "note": "分时开启",
       "ac": true,
       "volt": 220
      },
      {
       "name": "边缘计算网关 / 工控机",
       "cat": "控制",
       "watt": 35,
       "qty": 1,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "volt": 220
      },
      {
       "name": "通风散热风扇",
       "cat": "辅助",
       "watt": 30,
       "qty": 1,
       "hours": 6,
       "sim": 0.5,
       "note": "温控启停",
       "ac": true,
       "volt": 220
      },
      {
       "name": "备用小型水泵",
       "cat": "辅助",
       "watt": 120,
       "qty": 1,
       "hours": 1,
       "sim": 0.3,
       "note": "间歇负载，含启动冲击",
       "ac": true,
       "volt": 220
      },
      {
       "name": "检修插座 / 充电",
       "cat": "备用",
       "watt": 100,
       "qty": 1,
       "hours": 2,
       "sim": 0.3,
       "note": "间歇使用",
       "ac": true,
       "volt": 220
      }
     ],
     "project": {
      "name": "离网光伏供电系统（示例：智慧驿站 / 道路监测站）",
      "place": "上海（北纬 31.2°，东经 121.5°）"
     },
     "_resolved": [
      {
       "name": "LED 照明灯具",
       "cat": "照明",
       "qty": 8,
       "watt": 60,
       "hours": 10,
       "sim": 1,
       "note": "夜间 10 h 全开",
       "ac": true,
       "inductive": false
      },
      {
       "name": "网络摄像机",
       "cat": "安防监控",
       "qty": 4,
       "watt": 15,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "inductive": false
      },
      {
       "name": "工业交换机 / 路由器",
       "cat": "通信",
       "qty": 1,
       "watt": 12,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "inductive": false
      },
      {
       "name": "5G CPE / 无线回传",
       "cat": "通信",
       "qty": 1,
       "watt": 25,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "inductive": false
      },
      {
       "name": "环境 / 气象传感器",
       "cat": "监测",
       "qty": 2,
       "watt": 5,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "inductive": false
      },
      {
       "name": "信息发布显示屏",
       "cat": "展示",
       "qty": 1,
       "watt": 80,
       "hours": 8,
       "sim": 0.8,
       "note": "分时开启",
       "ac": true,
       "inductive": false
      },
      {
       "name": "边缘计算网关 / 工控机",
       "cat": "控制",
       "qty": 1,
       "watt": 35,
       "hours": 24,
       "sim": 1,
       "note": "24 h 连续",
       "ac": true,
       "inductive": false
      },
      {
       "name": "通风散热风扇",
       "cat": "辅助",
       "qty": 1,
       "watt": 30,
       "hours": 6,
       "sim": 0.5,
       "note": "温控启停",
       "ac": true,
       "inductive": false
      },
      {
       "name": "备用小型水泵",
       "cat": "辅助",
       "qty": 1,
       "watt": 120,
       "hours": 1,
       "sim": 0.3,
       "note": "间歇负载，含启动冲击",
       "ac": true,
       "inductive": false
      },
      {
       "name": "检修插座 / 充电",
       "cat": "备用",
       "qty": 1,
       "watt": 100,
       "hours": 2,
       "sim": 0.3,
       "note": "间歇使用",
       "ac": true,
       "inductive": false
      }
     ]
    },
    {
     "id": "pole_monitor",
     "name": "智慧灯杆 · 道路监控型",
     "desc": "一根杆：枪机 + 5G 回传 + 路灯，市电不可达的新建路段",
     "city": "北京",
     "params": {
      "vSys": 48,
      "nDay": 2,
      "dod": 0.85,
      "kInvP": 1.5
     },
     "loads": [
      {
       "ref": "cam_bullet",
       "qty": 2
      },
      {
       "ref": "rt_5g",
       "qty": 1
      },
      {
       "ref": "sw_8",
       "qty": 1
      },
      {
       "ref": "led_street",
       "qty": 2,
       "hours": 12
      }
     ],
     "_resolved": [
      {
       "name": "枪机（固定摄像机）",
       "cat": "视频监控",
       "qty": 2,
       "watt": 15,
       "hours": 24,
       "sim": 1,
       "note": "24 小时连续监控",
       "ac": false,
       "inductive": false
      },
      {
       "name": "5G CPE/路由器",
       "cat": "通信传输",
       "qty": 1,
       "watt": 25,
       "hours": 24,
       "sim": 1,
       "note": "5G 模组峰值更高",
       "ac": false,
       "inductive": false
      },
      {
       "name": "工业交换机 8 口",
       "cat": "通信传输",
       "qty": 1,
       "watt": 20,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "LED 路灯",
       "cat": "照明",
       "qty": 2,
       "watt": 30,
       "hours": 12,
       "sim": 1,
       "note": "夜间照明，可按调光曲线降低",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "checkpoint",
     "name": "治安卡口 / 电子警察",
     "desc": "抓拍 + 频闪 + 雷达，短时冲击大，峰值校核是重点",
     "city": "西安",
     "params": {
      "vSys": 48,
      "nDay": 1,
      "dod": 0.85,
      "kSurge": 3,
      "kInvP": 2
     },
     "loads": [
      {
       "ref": "cam_ai",
       "qty": 2
      },
      {
       "ref": "flash",
       "qty": 2,
       "hours": 12
      },
      {
       "ref": "radar",
       "qty": 1
      },
      {
       "ref": "sw_poe",
       "qty": 1
      },
      {
       "ref": "rt_5g",
       "qty": 1
      }
     ],
     "_resolved": [
      {
       "name": "AI 抓拍相机",
       "cat": "视频监控",
       "qty": 2,
       "watt": 45,
       "hours": 24,
       "sim": 1,
       "note": "带边缘算法，功耗高于普通枪机",
       "ac": false,
       "inductive": false
      },
      {
       "name": "电子警察频闪灯",
       "cat": "交通设施",
       "qty": 2,
       "watt": 80,
       "hours": 12,
       "sim": 1,
       "note": "短时冲击大，需校核峰值",
       "ac": false,
       "inductive": false
      },
      {
       "name": "毫米波雷达检测器",
       "cat": "交通感知",
       "qty": 1,
       "watt": 25,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "PoE 交换机（带受电）",
       "cat": "通信传输",
       "qty": 1,
       "watt": 60,
       "hours": 24,
       "sim": 1,
       "note": "按 PoE 预算取值",
       "ac": false,
       "inductive": false
      },
      {
       "name": "5G CPE/路由器",
       "cat": "通信传输",
       "qty": 1,
       "watt": 25,
       "hours": 24,
       "sim": 1,
       "note": "5G 模组峰值更高",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "vms",
     "name": "高速公路可变情报板",
     "desc": "诱导屏为主负载，面积受限时优先提效而非加板",
     "city": "兰州",
     "params": {
      "vSys": 48,
      "nDay": 1.5,
      "dod": 0.8,
      "kInvP": 1.5
     },
     "loads": [
      {
       "ref": "vms",
       "qty": 1,
       "hours": 12
      },
      {
       "ref": "rt_4g",
       "qty": 1
      },
      {
       "ref": "signal_ctrl",
       "qty": 1
      }
     ],
     "_resolved": [
      {
       "name": "可变信息标志（诱导屏）",
       "cat": "交通设施",
       "qty": 1,
       "watt": 300,
       "hours": 12,
       "sim": 1,
       "note": "屏体大面积，按亮度差异极大",
       "ac": true,
       "inductive": false
      },
      {
       "name": "4G 工业路由器",
       "cat": "通信传输",
       "qty": 1,
       "watt": 12,
       "hours": 24,
       "sim": 1,
       "note": "24 小时在线",
       "ac": false,
       "inductive": false
      },
      {
       "name": "信号控制机",
       "cat": "交通设施",
       "qty": 1,
       "watt": 60,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "irrigation",
     "name": "农田灌区 / 水利计量",
     "desc": "水位水质 + 视频，偏远无电区，自持天数取 3 天",
     "city": "郑州",
     "params": {
      "vSys": 24,
      "nDay": 3,
      "dod": 0.85
     },
     "loads": [
      {
       "ref": "water_l",
       "qty": 1
      },
      {
       "ref": "water_q",
       "qty": 1
      },
      {
       "ref": "cam_bullet",
       "qty": 1
      },
      {
       "ref": "rt_4g",
       "qty": 1
      }
     ],
     "_resolved": [
      {
       "name": "液位/水位计",
       "cat": "水利农业",
       "qty": 1,
       "watt": 5,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "水质多参数监测仪",
       "cat": "水利农业",
       "qty": 1,
       "watt": 15,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "枪机（固定摄像机）",
       "cat": "视频监控",
       "qty": 1,
       "watt": 15,
       "hours": 24,
       "sim": 1,
       "note": "24 小时连续监控",
       "ac": false,
       "inductive": false
      },
      {
       "name": "4G 工业路由器",
       "cat": "通信传输",
       "qty": 1,
       "watt": 12,
       "hours": 24,
       "sim": 1,
       "note": "24 小时在线",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "forest_fire",
     "name": "林草防火双光谱监控",
     "desc": "高点无人值守，运维困难，自持取 5 天、DoD 收紧",
     "city": "西宁",
     "params": {
      "vSys": 48,
      "nDay": 5,
      "dod": 0.75,
      "kTemp": 1.15
     },
     "loads": [
      {
       "ref": "fire_cam",
       "qty": 2
      },
      {
       "ref": "cam pano",
       "qty": 1
      },
      {
       "ref": "bridge",
       "qty": 1
      },
      {
       "ref": "heater",
       "qty": 1,
       "hours": 8
      }
     ],
     "_resolved": [
      {
       "name": "烟火识别摄像机",
       "cat": "林草防火",
       "qty": 2,
       "watt": 30,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "全景/多目相机",
       "cat": "视频监控",
       "qty": 1,
       "watt": 30,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "无线网桥",
       "cat": "通信传输",
       "qty": 1,
       "watt": 15,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "机柜加热/除雾器",
       "cat": "环境控制",
       "qty": 1,
       "watt": 50,
       "hours": 8,
       "sim": 1,
       "note": "低温季节短时大功率",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "borderless",
     "name": "边海防 / 无人值守巡检",
     "desc": "多相机 + 自组网 + 环控，极端工况，自持 7 天",
     "city": "乌鲁木齐",
     "params": {
      "vSys": 48,
      "nDay": 7,
      "dod": 0.7,
      "kTemp": 1.2,
      "kSurge": 4,
      "kInvP": 2
     },
     "loads": [
      {
       "ref": "cam_dome",
       "qty": 2
      },
      {
       "ref": "mesh",
       "qty": 1
      },
      {
       "ref": "wx_station",
       "qty": 1
      },
      {
       "ref": "heater",
       "qty": 2,
       "hours": 10
      },
      {
       "ref": "led_tunnel",
       "qty": 2,
       "hours": 12
      }
     ],
     "_resolved": [
      {
       "name": "球机（云台摄像机）",
       "cat": "视频监控",
       "qty": 2,
       "watt": 60,
       "hours": 24,
       "sim": 1,
       "note": "含云台与红外，24 h 值守",
       "ac": false,
       "inductive": false
      },
      {
       "name": "自组网电台",
       "cat": "通信传输",
       "qty": 1,
       "watt": 30,
       "hours": 24,
       "sim": 1,
       "note": "发射瞬间更高，需按峰值校核",
       "ac": false,
       "inductive": false
      },
      {
       "name": "一体化气象站",
       "cat": "环境监测",
       "qty": 1,
       "watt": 8,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "机柜加热/除雾器",
       "cat": "环境控制",
       "qty": 2,
       "watt": 50,
       "hours": 10,
       "sim": 1,
       "note": "低温季节短时大功率",
       "ac": false,
       "inductive": false
      },
      {
       "name": "隧道/下通道灯",
       "cat": "照明",
       "qty": 2,
       "watt": 60,
       "hours": 12,
       "sim": 1,
       "note": "常亮",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "urban_waterlog",
     "name": "城市内涝积水监测",
     "desc": "低洼路段液位 + 视频 + 诱导，雨季功率与阴雨叠加",
     "city": "广州",
     "params": {
      "vSys": 24,
      "nDay": 3,
      "dod": 0.85
     },
     "loads": [
      {
       "ref": "water_l",
       "qty": 1
      },
      {
       "ref": "cam_mini",
       "qty": 2
      },
      {
       "ref": "rt_4g",
       "qty": 1
      },
      {
       "ref": "lane_led",
       "qty": 1,
       "hours": 12
      }
     ],
     "_resolved": [
      {
       "name": "液位/水位计",
       "cat": "水利农业",
       "qty": 1,
       "watt": 5,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "半球/微型摄像机",
       "cat": "视频监控",
       "qty": 2,
       "watt": 10,
       "hours": 24,
       "sim": 1,
       "note": "室内或灯杆下视",
       "ac": false,
       "inductive": false
      },
      {
       "name": "4G 工业路由器",
       "cat": "通信传输",
       "qty": 1,
       "watt": 12,
       "hours": 24,
       "sim": 1,
       "note": "24 小时在线",
       "ac": false,
       "inductive": false
      },
      {
       "name": "LED 车道指示器",
       "cat": "交通设施",
       "qty": 1,
       "watt": 40,
       "hours": 12,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "park_lighting",
     "name": "景区 / 公园照明与广播",
     "desc": "照明为主，配广播与门禁",
     "city": "杭州",
     "params": {
      "vSys": 48,
      "nDay": 2,
      "dod": 0.85
     },
     "loads": [
      {
       "ref": "led_garden",
       "qty": 8,
       "hours": 12
      },
      {
       "ref": "speaker",
       "qty": 2
      },
      {
       "ref": "access",
       "qty": 1
      },
      {
       "ref": "cam_bullet",
       "qty": 2
      }
     ],
     "_resolved": [
      {
       "name": "LED 庭院/景观灯",
       "cat": "照明",
       "qty": 8,
       "watt": 20,
       "hours": 12,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "IP 音柱/广播",
       "cat": "交互发布",
       "qty": 2,
       "watt": 40,
       "hours": 8,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "门禁/报警主机",
       "cat": "安防",
       "qty": 1,
       "watt": 30,
       "hours": 24,
       "sim": 1,
       "note": "24 小时",
       "ac": false,
       "inductive": false
      },
      {
       "name": "枪机（固定摄像机）",
       "cat": "视频监控",
       "qty": 2,
       "watt": 15,
       "hours": 24,
       "sim": 1,
       "note": "24 小时连续监控",
       "ac": false,
       "inductive": false
      }
     ]
    },
    {
     "id": "mining_haul",
     "name": "矿区/港口无人卡口",
     "desc": "粉尘监测 + 雷达 + 大功率补光，含电机类负载",
     "city": "呼和浩特",
     "params": {
      "vSys": 48,
      "nDay": 2,
      "dod": 0.8,
      "kSurge": 5,
      "kInvP": 2
     },
     "loads": [
      {
       "ref": "aqi",
       "qty": 1
      },
      {
       "ref": "cam_ai",
       "qty": 2
      },
      {
       "ref": "radar",
       "qty": 1
      },
      {
       "ref": "wht_fill",
       "qty": 4,
       "hours": 8
      },
      {
       "ref": "barrier",
       "qty": 1
      }
     ],
     "_resolved": [
      {
       "name": "空气质量/扬尘噪声监测",
       "cat": "环境监测",
       "qty": 1,
       "watt": 25,
       "hours": 24,
       "sim": 1,
       "note": "含风扇采样",
       "ac": false,
       "inductive": false
      },
      {
       "name": "AI 抓拍相机",
       "cat": "视频监控",
       "qty": 2,
       "watt": 45,
       "hours": 24,
       "sim": 1,
       "note": "带边缘算法，功耗高于普通枪机",
       "ac": false,
       "inductive": false
      },
      {
       "name": "毫米波雷达检测器",
       "cat": "交通感知",
       "qty": 1,
       "watt": 25,
       "hours": 24,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "白光补光灯",
       "cat": "视频监控",
       "qty": 4,
       "watt": 60,
       "hours": 8,
       "sim": 1,
       "note": "抓拍联动，短时大功率",
       "ac": false,
       "inductive": false
      },
      {
       "name": "道闸主机",
       "cat": "交通设施",
       "qty": 1,
       "watt": 120,
       "hours": 2,
       "sim": 1,
       "note": "电机类，启动 3~7 倍",
       "ac": false,
       "inductive": true
      }
     ]
    },
    {
     "id": "home_offgrid",
     "name": "户用/值守岗亭离网",
     "desc": "生活负载，AC 经逆变折算，含压缩机类",
     "city": "成都",
     "params": {
      "vSys": 48,
      "nDay": 2,
      "dod": 0.8,
      "kInvP": 1.8
     },
     "loads": [
      {
       "ref": "pc",
       "qty": 1
      },
      {
       "ref": "monitor",
       "qty": 1
      },
      {
       "ref": "led_garden",
       "qty": 6,
       "hours": 6
      },
      {
       "ref": "fridge",
       "qty": 1,
       "hours": 8,
       "ac": true
      },
      {
       "ref": "screen_55",
       "qty": 1,
       "hours": 4
      }
     ],
     "_resolved": [
      {
       "name": "台式电脑（值守岗亭）",
       "cat": "办公值守",
       "qty": 1,
       "watt": 150,
       "hours": 6,
       "sim": 1,
       "note": "白天工作",
       "ac": true,
       "inductive": false
      },
      {
       "name": "显示器",
       "cat": "办公值守",
       "qty": 1,
       "watt": 45,
       "hours": 8,
       "sim": 1,
       "note": "白天值班",
       "ac": true,
       "inductive": false
      },
      {
       "name": "LED 庭院/景观灯",
       "cat": "照明",
       "qty": 6,
       "watt": 20,
       "hours": 6,
       "sim": 1,
       "note": "",
       "ac": false,
       "inductive": false
      },
      {
       "name": "小型冰箱（值守）",
       "cat": "办公值守",
       "qty": 1,
       "watt": 90,
       "hours": 8,
       "sim": 1,
       "note": "压缩机启动 3~5 倍",
       "ac": true,
       "inductive": true
      },
      {
       "name": "55 寸户外显示屏",
       "cat": "交互发布",
       "qty": 1,
       "watt": 150,
       "hours": 4,
       "sim": 1,
       "note": "",
       "ac": true,
       "inductive": false
      }
     ]
    }
   ]
  },
  "defaults": {
   "meta": {
    "name": "defaults",
    "unit": "见各项 unit 字段",
    "source": "与《离网光伏电池设备计算报告.xlsx》01_输入参数 / 03_辐照修正 / 07_成本与BOM 一致；电压平台为市售成品电池常规出厂档",
    "caveat": "改这里即改全局默认，界面与模板都会跟随；辐照与单价为示例值，正式项目须按现场与询价覆盖",
    "updated": "2026-12-18"
   },
   "params": [
    {
     "key": "vSys",
     "label": "系统直流电压",
     "unit": "V",
     "value": 48,
     "hint": "离网系统标称母线电压（01 表 C8）；出厂电压写在下方的「电池模块电压」，如 48 V 系统用 51.2 V 模组、36 V 系统用 38.4 V 模组",
     "section": "load",
     "kind": "select",
     "options": [
      12,
      24,
      36,
      48,
      72,
      96
     ]
    },
    {
     "key": "vAc",
     "label": "交流输出电压",
     "unit": "V",
     "value": 220,
     "min": 110,
     "max": 400,
     "hint": "单相交流输出",
     "section": "load",
     "acOnly": true
    },
    {
     "key": "freq",
     "label": "交流频率",
     "unit": "Hz",
     "value": 50,
     "min": 40,
     "max": 70,
     "hint": "工频，仅记录输出制式，不参与电量计算",
     "section": "load",
     "kind": "number",
     "acOnly": true
    },
    {
     "key": "kSim",
     "label": "系统同时系数 k_sim",
     "unit": "",
     "value": 0.8,
     "min": 0.3,
     "max": 1,
     "hint": "峰值负荷同时率，按同类项目经验取值",
     "section": "load"
    },
    {
     "key": "etaInv",
     "label": "逆变器效率 η_inv",
     "unit": "",
     "value": 0.92,
     "min": 0.8,
     "max": 0.99,
     "hint": "离网逆变器额定工况转换效率",
     "section": "load",
     "acOnly": true
    },
    {
     "key": "etaWire",
     "label": "线损及配电效率 η_wire",
     "unit": "",
     "value": 0.97,
     "min": 0.9,
     "max": 1,
     "hint": "交直流线缆 + 配电损耗后效率",
     "section": "load"
    },
    {
     "key": "kMargin",
     "label": "设计裕量系数 k_margin",
     "unit": "",
     "value": 1.2,
     "min": 1,
     "max": 2,
     "hint": "负荷增长、衰减及不确定性的综合裕量，只放大光伏侧日电量",
     "section": "load"
    },
    {
     "key": "kSurge",
     "label": "启动浪涌倍数",
     "unit": "倍",
     "value": 2,
     "min": 1,
     "max": 7,
     "hint": "感性负载 / 压缩机类启动冲击",
     "section": "load"
    },
    {
     "key": "cosPhi",
     "label": "功率因数 cosφ",
     "unit": "",
     "value": 0.95,
     "min": 0.6,
     "max": 1,
     "hint": "交流侧负载功率因数，用于交流电流与配电选型",
     "section": "load",
     "acOnly": true
    },
    {
     "key": "lat",
     "label": "项目纬度 φ",
     "unit": "°N",
     "value": 31.2,
     "min": 0,
     "max": 66,
     "hint": "选城市自动带出；城市库之外直接填纬度，倾角按经验式随之调整（南半球填绝对值）",
     "section": "res",
     "kind": "number"
    },
    {
     "key": "tiltMode",
     "label": "倾角口径",
     "unit": "",
     "value": "annual",
     "hint": "全年最优 / 冬季加权，一键切换",
     "section": "res",
     "kind": "segment",
     "options": [
      "annual",
      "winter"
     ]
    },
    {
     "key": "tiltShift",
     "label": "冬季倾角偏移",
     "unit": "°",
     "value": 15,
     "min": 0,
     "max": 30,
     "hint": "冬季口径在纬度基础上加的量；实际冬季最佳多落在 +10°~+20°",
     "section": "res",
     "kind": "number"
    },
    {
     "key": "tilt",
     "label": "组件安装倾角",
     "unit": "°",
     "value": 30,
     "min": 0,
     "max": 90,
     "hint": "默认按纬度经验式给出建议值（φ≤25° 取 φ；25°<φ≤50° 取 0.866φ+3.3°；φ>50° 取 0.766φ+10.3°）；改倾角须同步复核月度倾角修正系数",
     "section": "res"
    },
    {
     "key": "azimuth",
     "label": "方位角",
     "unit": "°",
     "value": 0,
     "min": -90,
     "max": 90,
     "hint": "正南为 0°，偏东为负、偏西为正",
     "section": "res"
    },
    {
     "key": "tMax",
     "label": "极端最高环境温度",
     "unit": "℃",
     "value": 40,
     "min": -20,
     "max": 60,
     "hint": "用于组件高温电压折减（电池片温度 ≈ 环境 + 温升）",
     "section": "res"
    },
    {
     "key": "tMin",
     "label": "极端最低环境温度",
     "unit": "℃",
     "value": -10,
     "min": -60,
     "max": 30,
     "hint": "用于组件低温开路电压校核",
     "section": "res"
    },
    {
     "key": "dTemp",
     "label": "组件工作温升",
     "unit": "℃",
     "value": 25,
     "min": 0,
     "max": 45,
     "hint": "NOCT 法简化：电池片温度 ≈ 环境温度 + 温升",
     "section": "res"
    },
    {
     "key": "fDust",
     "label": "灰尘失配老化折减",
     "unit": "",
     "value": 0.95,
     "min": 0.7,
     "max": 1,
     "hint": "积灰、组件失配、首年衰减",
     "section": "derate"
    },
    {
     "key": "fWeak",
     "label": "温度及弱光折减",
     "unit": "",
     "value": 0.9,
     "min": 0.6,
     "max": 1,
     "hint": "非 STC 工况运行折减",
     "section": "derate"
    },
    {
     "key": "fMppt",
     "label": "MPPT 控制器效率",
     "unit": "",
     "value": 0.98,
     "min": 0.85,
     "max": 1,
     "hint": "最大功率点跟踪转换效率",
     "section": "derate"
    },
    {
     "key": "fDcLine",
     "label": "直流线损效率",
     "unit": "",
     "value": 0.98,
     "min": 0.85,
     "max": 1,
     "hint": "阵列至控制器直流侧线损",
     "section": "derate"
    },
    {
     "key": "fCharge",
     "label": "电池充电效率",
     "unit": "",
     "value": 0.95,
     "min": 0.75,
     "max": 1,
     "hint": "离网系统需经电池储能环节",
     "section": "derate"
    },
    {
     "key": "nDay",
     "label": "设计自给天数 N_day",
     "unit": "天",
     "value": 3,
     "min": 0,
     "max": 15,
     "hint": "连续无有效辐照的保障天数，运维困难的高点取 3~7 天",
     "section": "batt"
    },
    {
     "key": "nGap",
     "label": "阴雨天间隔天数 D_gap",
     "unit": "天",
     "value": 7,
     "min": 0,
     "max": 60,
     "hint": "两段连阴雨之间可用于回充的晴期天数（手册 §3.9 口径）。换城市按气候区自动取建议档位（四川盆地 3 / 长三角·华南 5 / 云贵 8 / 华北 10 / 西北青藏 12，库外回落 7），手改后不再跟随；只出充满天数与判定，不参与电池与阵列容量反推；填 0 = 不做回充校核",
     "section": "batt"
    },
    {
     "key": "dod",
     "label": "允许放电深度 DOD",
     "unit": "",
     "value": 0.8,
     "min": 0.3,
     "max": 1,
     "hint": "磷酸铁锂推荐 0.8；铅酸 0.5~0.6",
     "section": "batt"
    },
    {
     "key": "fBatt",
     "label": "电池放电效率 η_batt",
     "unit": "",
     "value": 0.95,
     "min": 0.8,
     "max": 1,
     "hint": "电池放电侧效率",
     "section": "batt"
    },
    {
     "key": "fTemp",
     "label": "低温容量修正 f_temp",
     "unit": "",
     "value": 0.9,
     "min": 0.5,
     "max": 1,
     "hint": "冬季低温可用容量折减",
     "section": "batt"
    },
    {
     "key": "vMod",
     "label": "电池模块电压",
     "unit": "V",
     "value": 51.2,
     "min": 12,
     "max": 120,
     "hint": "磷酸铁锂标准模块出厂电压",
     "section": "batt"
    },
    {
     "key": "cMod",
     "label": "单模组容量",
     "unit": "Ah",
     "value": 100,
     "min": 1,
     "max": 1000,
     "hint": "电池库里的成品模组档位（如 51.2 V / 100 Ah 模组填 100），用于算模组并数与实配容量",
     "section": "batt"
    },
    {
     "key": "capStep",
     "label": "容量圆整步长",
     "unit": "Ah",
     "value": 10,
     "hint": "设计容量 = 计算容量向上取整到该步长的倍数（下单建议 5 或 10 的倍数）",
     "section": "batt",
     "kind": "select",
     "options": [
      5,
      10,
      20,
      50,
      100
     ]
    },
    {
     "key": "cRateChg",
     "label": "允许充电倍率",
     "unit": "C",
     "value": 0.5,
     "min": 0.1,
     "max": 2,
     "hint": "电池允许最大充电倍率，超出需控制器限流",
     "section": "batt"
    },
    {
     "key": "cRateDis",
     "label": "允许放电倍率",
     "unit": "C",
     "value": 1,
     "min": 0.2,
     "max": 5,
     "hint": "电池允许持续放电倍率",
     "section": "batt"
    },
    {
     "key": "battChem",
     "label": "电池体系",
     "unit": "",
     "value": "LiFePO4",
     "hint": "决定出厂电压档位与容量折算用的建议放电深度；三元锂需热管理，铅酸循环寿命短",
     "section": "batt",
     "kind": "select",
     "options": [
      "LiFePO4",
      "Lead-acid",
      "Na-ion",
      "Li-ion"
     ]
    },
    {
     "key": "vMpptMax",
     "label": "MPPT 最高输入电压",
     "unit": "V",
     "value": 150,
     "min": 0,
     "max": 1500,
     "hint": "控制器允许最高开路电压，低温 V_oc 不得超过",
     "section": "pv"
    },
    {
     "key": "vMpptMin",
     "label": "MPPT 最低工作电压",
     "unit": "V",
     "value": 60,
     "min": 0,
     "max": 1500,
     "hint": "MPPT 满功率跟踪下限，高温 V_mp 应不低于",
     "section": "pv"
    },
    {
     "key": "iCtrl",
     "label": "控制器额定电流",
     "unit": "A",
     "value": 60,
     "min": 1,
     "max": 600,
     "hint": "单台候选规格",
     "section": "dev"
    },
    {
     "key": "kCtrl",
     "label": "控制器电流安全系数",
     "unit": "",
     "value": 1.25,
     "min": 1,
     "max": 2,
     "hint": "按 Isc 的 1.25 倍选型",
     "section": "dev"
    },
    {
     "key": "pInv",
     "label": "逆变器额定功率",
     "unit": "W",
     "value": 3000,
     "min": 100,
     "max": 200000,
     "hint": "候选机型持续输出功率",
     "section": "dev",
     "acOnly": true
    },
    {
     "key": "kInvSurge",
     "label": "逆变器浪涌倍数",
     "unit": "倍",
     "value": 2,
     "min": 1,
     "max": 5,
     "hint": "短时浪涌输出能力",
     "section": "dev",
     "acOnly": true
    },
    {
     "key": "kInvP",
     "label": "逆变器功率安全系数",
     "unit": "",
     "value": 1.2,
     "min": 1,
     "max": 3,
     "hint": "持续输出相对峰值负荷的裕量",
     "section": "dev",
     "acOnly": true
    },
    {
     "key": "lDc",
     "label": "直流电缆单程长度",
     "unit": "m",
     "value": 20,
     "min": 1,
     "max": 500,
     "hint": "阵列至控制器单程距离",
     "section": "dev"
    },
    {
     "key": "uDrop",
     "label": "允许直流压降",
     "unit": "",
     "value": 0.03,
     "min": 0.01,
     "max": 0.05,
     "hint": "直流侧推荐 ≤ 3%",
     "section": "dev"
    },
    {
     "key": "kCond",
     "label": "铜导体电导系数 κ",
     "unit": "",
     "value": 56,
     "min": 30,
     "max": 60,
     "hint": "S = 2LI ÷ (κ·ΔU)，S 单位 mm²",
     "section": "dev"
    },
    {
     "key": "kGenMin",
     "label": "发电裕度下限",
     "unit": "",
     "value": 1,
     "min": 1,
     "max": 2,
     "hint": "最差月日发电量 ÷ 直流侧日需电量，低于此值判为需扩容",
     "section": "pv"
    }
   ],
   "battPlatforms": [
    {
     "chem": "LiFePO4",
     "vClass": 12,
     "vNom": 12.8,
     "cells": 4,
     "vCell": 3.2,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": "单体 3.2 V，出厂电压 = 3.2 × 串数"
    },
    {
     "chem": "LiFePO4",
     "vClass": 24,
     "vNom": 25.6,
     "cells": 8,
     "vCell": 3.2,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": "单体 3.2 V，出厂电压 = 3.2 × 串数"
    },
    {
     "chem": "LiFePO4",
     "vClass": 36,
     "vNom": 38.4,
     "cells": 12,
     "vCell": 3.2,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": "单体 3.2 V，出厂电压 = 3.2 × 串数"
    },
    {
     "chem": "LiFePO4",
     "vClass": 48,
     "vNom": 51.2,
     "cells": 16,
     "vCell": 3.2,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": "单体 3.2 V，出厂电压 = 3.2 × 串数"
    },
    {
     "chem": "LiFePO4",
     "vClass": 72,
     "vNom": 76.8,
     "cells": 24,
     "vCell": 3.2,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": "单体 3.2 V，出厂电压 = 3.2 × 串数"
    },
    {
     "chem": "LiFePO4",
     "vClass": 96,
     "vNom": 102.4,
     "cells": 32,
     "vCell": 3.2,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 3500,
     "note": "单体 3.2 V，出厂电压 = 3.2 × 串数"
    },
    {
     "chem": "Lead-acid",
     "vClass": 12,
     "vNom": 12,
     "cells": 1,
     "vCell": 12,
     "iMax": 50,
     "dodRecommend": 0.5,
     "cycleLife": 1000,
     "note": "按 12 V 成品单体串联（内部 6 格 × 2 V）"
    },
    {
     "chem": "Lead-acid",
     "vClass": 24,
     "vNom": 24,
     "cells": 2,
     "vCell": 12,
     "iMax": 50,
     "dodRecommend": 0.5,
     "cycleLife": 1000,
     "note": "按 12 V 成品单体串联（内部 6 格 × 2 V）"
    },
    {
     "chem": "Lead-acid",
     "vClass": 36,
     "vNom": 36,
     "cells": 3,
     "vCell": 12,
     "iMax": 50,
     "dodRecommend": 0.5,
     "cycleLife": 1000,
     "note": "按 12 V 成品单体串联（内部 6 格 × 2 V）"
    },
    {
     "chem": "Lead-acid",
     "vClass": 48,
     "vNom": 48,
     "cells": 4,
     "vCell": 12,
     "iMax": 50,
     "dodRecommend": 0.5,
     "cycleLife": 1000,
     "note": "按 12 V 成品单体串联（内部 6 格 × 2 V）"
    },
    {
     "chem": "Lead-acid",
     "vClass": 72,
     "vNom": 72,
     "cells": 6,
     "vCell": 12,
     "iMax": 50,
     "dodRecommend": 0.5,
     "cycleLife": 1000,
     "note": "按 12 V 成品单体串联（内部 6 格 × 2 V）"
    },
    {
     "chem": "Lead-acid",
     "vClass": 96,
     "vNom": 96,
     "cells": 8,
     "vCell": 12,
     "iMax": 50,
     "dodRecommend": 0.5,
     "cycleLife": 1000,
     "note": "按 12 V 成品单体串联（内部 6 格 × 2 V）"
    },
    {
     "chem": "Na-ion",
     "vClass": 12,
     "vNom": 12,
     "cells": 4,
     "vCell": 3,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 2500,
     "note": "单体 3.0 V；市售 48 V 体系多为 15–16 S（45–51.2 V），下单以厂家为准"
    },
    {
     "chem": "Na-ion",
     "vClass": 24,
     "vNom": 24,
     "cells": 8,
     "vCell": 3,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 2500,
     "note": "单体 3.0 V；市售 48 V 体系多为 15–16 S（45–51.2 V），下单以厂家为准"
    },
    {
     "chem": "Na-ion",
     "vClass": 36,
     "vNom": 36,
     "cells": 12,
     "vCell": 3,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 2500,
     "note": "单体 3.0 V；市售 48 V 体系多为 15–16 S（45–51.2 V），下单以厂家为准"
    },
    {
     "chem": "Na-ion",
     "vClass": 48,
     "vNom": 48,
     "cells": 16,
     "vCell": 3,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 2500,
     "note": "单体 3.0 V；市售 48 V 体系多为 15–16 S（45–51.2 V），下单以厂家为准"
    },
    {
     "chem": "Na-ion",
     "vClass": 72,
     "vNom": 72,
     "cells": 24,
     "vCell": 3,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 2500,
     "note": "单体 3.0 V；市售 48 V 体系多为 15–16 S（45–51.2 V），下单以厂家为准"
    },
    {
     "chem": "Na-ion",
     "vClass": 96,
     "vNom": 96,
     "cells": 32,
     "vCell": 3,
     "iMax": 60,
     "dodRecommend": 0.9,
     "cycleLife": 2500,
     "note": "单体 3.0 V；市售 48 V 体系多为 15–16 S（45–51.2 V），下单以厂家为准"
    },
    {
     "chem": "Li-ion",
     "vClass": 12,
     "vNom": 11.1,
     "cells": 3,
     "vCell": 3.7,
     "iMax": 60,
     "dodRecommend": 0.8,
     "cycleLife": 1000,
     "note": "三元单体 3.7 V；48 V 成品常见 13 S（48.1 V）或 14 S（51.8 V）"
    },
    {
     "chem": "Li-ion",
     "vClass": 24,
     "vNom": 25.9,
     "cells": 7,
     "vCell": 3.7,
     "iMax": 60,
     "dodRecommend": 0.8,
     "cycleLife": 1000,
     "note": "三元单体 3.7 V；48 V 成品常见 13 S（48.1 V）或 14 S（51.8 V）"
    },
    {
     "chem": "Li-ion",
     "vClass": 36,
     "vNom": 37,
     "cells": 10,
     "vCell": 3.7,
     "iMax": 60,
     "dodRecommend": 0.8,
     "cycleLife": 1000,
     "note": "三元单体 3.7 V；48 V 成品常见 13 S（48.1 V）或 14 S（51.8 V）"
    },
    {
     "chem": "Li-ion",
     "vClass": 48,
     "vNom": 48.1,
     "cells": 13,
     "vCell": 3.7,
     "iMax": 60,
     "dodRecommend": 0.8,
     "cycleLife": 1000,
     "note": "三元单体 3.7 V；48 V 成品常见 13 S（48.1 V）或 14 S（51.8 V）"
    },
    {
     "chem": "Li-ion",
     "vClass": 72,
     "vNom": 74,
     "cells": 20,
     "vCell": 3.7,
     "iMax": 60,
     "dodRecommend": 0.8,
     "cycleLife": 1000,
     "note": "三元单体 3.7 V；48 V 成品常见 13 S（48.1 V）或 14 S（51.8 V）"
    },
    {
     "chem": "Li-ion",
     "vClass": 96,
     "vNom": 96.2,
     "cells": 26,
     "vCell": 3.7,
     "iMax": 60,
     "dodRecommend": 0.8,
     "cycleLife": 1000,
     "note": "三元单体 3.7 V；48 V 成品常见 13 S（48.1 V）或 14 S（51.8 V）"
    }
   ],
   "gapSuggest": {
    "byRegion": {
     "SCP": 3,
     "YGP": 8,
     "YRD": 5,
     "SCB": 5,
     "NC": 10,
     "NW": 12,
     "QT": 12
    },
    "fallback": 7,
    "lowIrradiance": 3.6,
    "lowIrradianceGap": 4,
    "winterShift": 3,
    "cap": 15,
    "source": "按城市库 region 气候区（SCP 四川盆地 / YGP 云贵高原 / YRD 长江中下游 / SCB 华南沿海 / NC 华北东北 / NW 西北 / QT 青藏）整理的连阴雨过程之间晴期天数经验档位",
    "caveat": "经验档位，非实测阴雨统计：低辐照站点（年均 < 3.6 kWh/m²·日，如成都 3.1 / 重庆 3.0 / 贵阳 3.0）自动收紧到 4 天，冬季加权口径加 3 天封顶 15 天。正式项目请用项目地气象部门的连阴雨日数或逐日辐照序列覆盖本表"
   },
   "tilt": {
    "note": "倾角修正系数：把水平面日均辐照折算到安装面（报告示例为北纬 31°、倾角 30°、正南）。换倾角或换城市时整列覆盖，正式方案用 PVGIS / NASA POWER 复核。",
    "items": [
     {
      "label": "1 月",
      "value": 1.3,
      "note": "冬季辐照最低，倾角增益最大"
     },
     {
      "label": "2 月",
      "value": 1.22,
      "note": ""
     },
     {
      "label": "3 月",
      "value": 1.1,
      "note": ""
     },
     {
      "label": "4 月",
      "value": 1,
      "note": ""
     },
     {
      "label": "5 月",
      "value": 0.92,
      "note": ""
     },
     {
      "label": "6 月",
      "value": 0.88,
      "note": "梅雨季节"
     },
     {
      "label": "7 月",
      "value": 0.9,
      "note": "夏季辐照最高"
     },
     {
      "label": "8 月",
      "value": 0.95,
      "note": ""
     },
     {
      "label": "9 月",
      "value": 1.03,
      "note": ""
     },
     {
      "label": "10 月",
      "value": 1.15,
      "note": ""
     },
     {
      "label": "11 月",
      "value": 1.26,
      "note": ""
     },
     {
      "label": "12 月",
      "value": 1.32,
      "note": "最差月（修正后 PSH 最低）"
     }
    ]
   },
   "bom": {
    "note": "单价为示例市场参考价，用于方案比选，不构成采购报价；数量列标「自动」的行由组件块数 / 电池模块数 / 控制器台数 / 电缆长度回填。",
    "items": [
     {
      "key": "mod",
      "cat": "发电",
      "name": "光伏组件",
      "spec": "550 Wp 单晶硅",
      "unit": "块",
      "auto": "N_mod",
      "qty": 0,
      "price": 620,
      "note": "按阵列串并联结果回填"
     },
     {
      "key": "batt",
      "cat": "储能",
      "name": "磷酸铁锂电池模块",
      "spec": "51.2 V / 100 Ah / 5.12 kWh",
      "unit": "组",
      "auto": "N_total",
      "qty": 0,
      "price": 4800,
      "note": "含 BMS"
     },
     {
      "key": "ctrl",
      "cat": "控制",
      "name": "MPPT 充电控制器",
      "spec": "60 A / 150 V",
      "unit": "台",
      "auto": "N_ctrl",
      "qty": 0,
      "price": 1800,
      "note": "支持多机并联"
     },
     {
      "key": "inv",
      "cat": "变流",
      "name": "离网逆变器",
      "spec": "3 kW / 48 V 纯正弦波",
      "unit": "台",
      "auto": "",
      "qty": 1,
      "price": 3200,
      "note": "浪涌 2 倍额定"
     },
     {
      "key": "rack",
      "cat": "结构",
      "name": "光伏支架",
      "spec": "30° 固定倾角，铝合金 / 镀锌钢",
      "unit": "套",
      "auto": "",
      "qty": 1,
      "price": 1800,
      "note": "含紧固件，按风压复核"
     },
     {
      "key": "combo",
      "cat": "配电",
      "name": "直流汇流箱",
      "spec": "6 进 1 出，带 SPD",
      "unit": "台",
      "auto": "",
      "qty": 1,
      "price": 800,
      "note": "每串熔断器保护"
     },
     {
      "key": "cableDc",
      "cat": "线缆",
      "name": "光伏直流电缆",
      "spec": "50 mm² / DC 150 V",
      "unit": "m",
      "auto": "cableDc",
      "qty": 0,
      "price": 28,
      "note": "按单程长度往返计"
     },
     {
      "key": "cableAc",
      "cat": "线缆",
      "name": "交流电缆",
      "spec": "YJV 3×4 mm²",
      "unit": "m",
      "auto": "",
      "qty": 30,
      "price": 12,
      "note": "逆变器至配电箱"
     },
     {
      "key": "breaker",
      "cat": "保护",
      "name": "直流断路器 / 熔断器",
      "spec": "DC 125 A / 150 V",
      "unit": "只",
      "auto": "",
      "qty": 2,
      "price": 180,
      "note": "电池侧 + 阵列侧"
     },
     {
      "key": "acspd",
      "cat": "保护",
      "name": "交流配电及 SPD",
      "spec": "AC 220 V，II 级浪涌保护",
      "unit": "套",
      "auto": "",
      "qty": 1,
      "price": 650,
      "note": "含漏电 / 过欠压保护"
     },
     {
      "key": "box",
      "cat": "配电",
      "name": "成套配电箱",
      "spec": "户外防雨 IP54",
      "unit": "台",
      "auto": "",
      "qty": 1,
      "price": 500,
      "note": "含接地排"
     },
     {
      "key": "earth",
      "cat": "接地",
      "name": "接地与防雷",
      "spec": "接地极 + 等电位连接",
      "unit": "套",
      "auto": "",
      "qty": 1,
      "price": 1200,
      "note": "接地电阻 ≤ 4 Ω"
     },
     {
      "key": "work",
      "cat": "施工",
      "name": "安装调试施工费",
      "spec": "含支架安装、布线、调试",
      "unit": "项",
      "auto": "",
      "qty": 1,
      "price": 6000,
      "note": "按现场条件调整"
     },
     {
      "key": "other",
      "cat": "其他",
      "name": "运输及不可预见费",
      "spec": "—",
      "unit": "项",
      "auto": "",
      "qty": 1,
      "price": 1500,
      "note": "约设备费 3%~5%"
     }
    ]
   },
   "project": {
    "note": "报告 01 表 B5/B6/B7 的项目元信息，纯手填；date 留空表示按系统当天自动填写",
    "name": "离网光伏供电系统（示例：智慧驿站 / 道路监测站）",
    "place": "上海（北纬 31.2°，东经 121.5°）",
    "date": ""
   }
  }
 }
};
