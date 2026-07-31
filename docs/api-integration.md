# API 对接文档

本仓库前端（Web / Android / 桌面版）的 AI 解读功能统一通过 `/interpret` 流式接口与服务端通信。客户端**只发送结构化排盘数据**，不包含任何提示词内容；完整的 AI 提示词由服务端构建。本仓库不包含服务端实现，下文给出完整协议说明，便于自建后端或对接现有服务。

## 1. 接口概览

| 项 | 值 |
| --- | --- |
| 方法 | `POST /interpret` |
| 鉴权 | `Authorization: Bearer <token>`（游客/用户登录后签发） |
| 请求体 | JSON（见下） |
| 响应 | `text/event-stream`（SSE 流式） |

## 2. 请求体

```json
{
  "feature": "ziwei",
  "payload": { "...": "结构化排盘数据" },
  "question": "用户提问（可空字符串）",
  "provider_id": "deepseek",       // 可选，指定模型供应商
  "model_id": "deepseek-chat"      // 可选，指定模型
}
```

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `feature` | string | 是 | 功能标识，取值见下表，长度 ≤ 32 |
| `payload` | object | 是 | 结构化排盘数据，结构随 feature 变化 |
| `question` | string | 否 | 用户问题，长度 ≤ 4000 |
| `provider_id` | string | 否 | 模型供应商标识 |
| `model_id` | string | 否 | 模型标识 |

## 3. feature 与 payload 结构

### 3.1 ziwei（紫微斗数）

```json
{
  "feature": "ziwei",
  "payload": {
    "text": "排盘数据文本（十二宫星曜、三方四正、四化、大限等）",
    "view": "mingpan",
    "focusPalace": "夫妻宫",
    "theme": "感情婚姻专题",
    "hasYunxianStack": true,
    "reference": "RAG 参考样本（可选，放入 user 消息的独立参考块）"
  },
  "question": "今年适合换工作吗"
}
```

| 字段 | 说明 |
| --- | --- |
| `text` | 命盘核心数据文本，由客户端排盘引擎生成 |
| `view` | 当前盘面层级：`mingpan` 本命盘 / `daxian` 大限盘 / `liunian` 流年盘 / `liuyue` 流月盘 / `liuri` 流日盘 / `liushi` 流时盘 |
| `focusPalace` | 当前聚焦宫位（如 `夫妻宫`），可选 |
| `theme` | 当前分析主题名称，可选 |
| `hasYunxianStack` | 是否附带多层运限栈数据（大限/流年/流月/流日/流时五层叠加） |
| `reference` | 知识库参考样本文本，可选；服务端会放入 user 消息段独立块 |

### 3.2 bazi（八字命理）

```json
{
  "feature": "bazi",
  "payload": {
    "text": "命局数据文本（四柱、十神、藏干、纳音、格局用神、五行统计、大运、神煞、刑冲克害）"
  },
  "question": "我的财运如何"
}
```

### 3.3 meihua（梅花易数）

```json
{
  "feature": "meihua",
  "payload": {
    "text": "起卦结果文本（本卦/变卦/互卦、体用、旺衰、主互变卦象辞）"
  },
  "question": "此事可否成功"
}
```

### 3.4 liuyao（六爻占卜）

```json
{
  "feature": "liuyao",
  "payload": {
    "text": "六爻卦数据文本（干支、六亲、六兽、世应、用神、动爻等）"
  },
  "question": "财运如何"
}
```

### 3.5 hehun（八字合婚）

```json
{
  "feature": "hehun",
  "payload": {
    "report": { "合婚规则计算结果 JSON" }
  },
  "question": ""
}
```

`report` 为客户端合婚规则引擎计算的完整结果对象（年命、夫妻宫、配偶星三关判级、大运同步、神煞等），由服务端依据传统合婚框架润色为解读文本。

## 4. 响应格式（SSE）

`Content-Type: text/event-stream`，每行一个事件，空行分隔：

```
data: {"chunk": "文本增量"}

data: {"chunk": "文本增量"}

data: [DONE]
```

- 正常结束：发送 `data: [DONE]`
- 流中出错：发送 `data: {"error": "错误信息"}`
- 错误信息已做安全化处理，不会泄露 API 密钥、内部 URL 或堆栈

客户端按 `data: ` 前缀解析，`chunk` 字段为文本增量，直接追加展示即可。

## 5. 错误码

| 状态码 | 含义 | detail 示例 |
| --- | --- | --- |
| 400 | 参数错误 / 不支持的 feature | `不支持的 feature: xxx` / `feature is required` |
| 401 | 未认证或 token 失效 | — |
| 402 | 配额用尽 | `Quota exhausted` |
| 500 | 服务端异常（流中） | 通过 SSE `{"error": ...}` 下发 |

## 6. 自建后端指南

本仓库前端通过 `feature + payload + question` 与后端解耦，自建后端只需实现一个等价端点：

1. 校验 `feature` 是否支持，不支持返回 400
2. 根据 `feature` 构建 LLM 消息列表：
   - system 消息：对应功能的人设、判级/断语铁律、输出规范（**核心提示词，建议保持私有**）
   - user 消息：将 `payload` 序列化为数据文本，附加 `question`
3. 调用任意 OpenAI 兼容接口流式生成
4. 将增量以 `data: {"chunk": ...}` 回传，结束发 `data: [DONE]`

前端 `feature` 与消息构建的映射是服务端的私有实现细节，开源仓库不包含提示词内容；自建后端时可自行设计人设与规则。
