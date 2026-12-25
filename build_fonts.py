# -*- coding: utf-8 -*-
"""
build_fonts.py — 为序引延航官网生成 Brand v4.0 自托管 Noto Sans SC 可变字体子集

按使用频次分为两片（配合精确 unicode-range）：
  1. NotoSansSC-Core.woff2：首页、关于页、全局页眉/页脚/弹窗脚本及全站 h1–h4 标题用字（首屏快速加载）
  2. NotoSansSC-Body.woff2：其余深度研究、拆解、报告与市场地图正文用字（按需加载）

拉丁字母与数字由 brand-tokens.css 中的 Funnel_Sans.woff2 承接。
运行环境：需安装 fontTools 的系统 Python，且本机存在 Windows NotoSansSC-VF.ttf。
用法：python site/build_fonts.py
"""
from __future__ import annotations

import os
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT / "assets" / "sq"
OUT_CSS = OUT_DIR / "noto-sans-sc.css"

CORE_PAGES = [
    "index.html",
    "about/index.html",
    "_partials/header.html",
    "_partials/footer.html",
    "assets/sq/site.js",
]

ALL_PAGES = [
    "index.html",
    "about/index.html",
    "report/index.html",
    "report/01/index.html",
    "report/semrush-ai-visibility-2026/index.html",
    "briefs/index.html",
    "briefs/2026-05-27/index.html",
    "briefs/2026-06-01/index.html",
    "briefs/2026-06-03/index.html",
    "briefs/2026-07-08/index.html",
    "cases/index.html",
    "cases/wyze/index.html",
    "cases/comfrt/index.html",
    "cases/shein/index.html",
    "markets/index.html",
]

CJK_PUNCT_RE = re.compile(r"[\u2014-\u2026\u3000-\u303f\u3400-\u9fff\uff01-\uff65]")
EXTRA_CORE_TEXT = (
    "序引延航序引海图序引智库关于我们联系我们搜索菜单收起关闭返回修改复制邮件内容"
    "站内搜索正在加载站内索引没有找到相关内容品牌拆解研究报告独立站市场地图"
    "「」『』《》【】（）·—…，。、：；？！“”‘’"
)


def strip_html(raw: str) -> str:
    body = re.sub(r"<(?:style|script)\b[^>]*>.*?</(?:style|script)>", " ", raw, flags=re.S | re.I)
    return re.sub(r"<[^>]+>", " ", body)


def collect_chars() -> tuple[set[str], set[str]]:
    core_text = [EXTRA_CORE_TEXT]
    for rel in CORE_PAGES:
        p = ROOT / rel
        if p.exists():
            raw = p.read_text(encoding="utf-8", errors="ignore")
            core_text.append(strip_html(raw) if p.suffix == ".html" else raw)

    body_text = []
    for rel in ALL_PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        raw = p.read_text(encoding="utf-8", errors="ignore")
        cleaned = strip_html(raw)
        body_text.append(cleaned)
        # Put all h1-h4 heading chars into core subset for crisp instant headings on inner pages
        for h in re.findall(r"<h[1-4][^>]*>(.*?)</h[1-4]>", raw, flags=re.S | re.I):
            core_text.append(re.sub(r"<[^>]+>", "", h))

    core_chars = set(CJK_PUNCT_RE.findall("".join(core_text)))
    all_chars = set(CJK_PUNCT_RE.findall("".join(body_text))) | core_chars
    rest_chars = all_chars - core_chars
    return core_chars, rest_chars


def to_unicode_range(chars: set[str]) -> str:
    cps = sorted(ord(c) for c in chars)
    if not cps:
        return ""
    ranges = []
    start = prev = cps[0]
    for cp in cps[1:]:
        if cp == prev + 1:
            prev = cp
        else:
            ranges.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
            start = prev = cp
    ranges.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
    return ", ".join(ranges)


def build_subset(source: Path, chars: set[str], out_path: Path) -> int:
    with TTFont(source, recalcTimestamp=False) as font:
        opts = subset.Options()
        opts.name_IDs += [13, 14]  # Keep license and license URL
        pack = subset.Subsetter(options=opts)
        pack.populate(text="".join(sorted(chars)))
        pack.subset(font)
        font.flavor = "woff2"
        out_path.parent.mkdir(parents=True, exist_ok=True)
        font.save(out_path)
    return out_path.stat().st_size


def main() -> None:
    source = Path(os.environ["WINDIR"]) / "Fonts" / "NotoSansSC-VF.ttf"
    if not source.exists():
        raise FileNotFoundError(f"未找到字体源文件：{source}")
    core_chars, rest_chars = collect_chars()
    core_file = OUT_DIR / "NotoSansSC-Core.woff2"
    body_file = OUT_DIR / "NotoSansSC-Body.woff2"

    core_size = build_subset(source, core_chars, core_file)
    body_size = build_subset(source, rest_chars, body_file)

    css = (
        "/* 序引延航 · Brand v4.0 自托管 Noto Sans SC 可变字体（由 site/build_fonts.py 生成，勿手改）\n"
        "   拉丁字母与数字由 brand-tokens.css 中的 Funnel Sans 承接。 */\n"
        "@font-face {\n"
        '  font-family: "Noto Sans SC";\n'
        "  font-style: normal;\n"
        "  font-weight: 100 900;\n"
        "  font-display: swap;\n"
        '  src: url("NotoSansSC-Core.woff2") format("woff2");\n'
        f"  unicode-range: {to_unicode_range(core_chars)};\n"
        "}\n"
        "@font-face {\n"
        '  font-family: "Noto Sans SC";\n'
        "  font-style: normal;\n"
        "  font-weight: 100 900;\n"
        "  font-display: swap;\n"
        '  src: url("NotoSansSC-Body.woff2") format("woff2");\n'
        f"  unicode-range: {to_unicode_range(rest_chars)};\n"
        "}\n"
    )
    OUT_CSS.write_text(css, encoding="utf-8")
    print(f"Core: {len(core_chars)} chars -> {core_file.name} ({core_size:,} B)")
    print(f"Body: {len(rest_chars)} chars -> {body_file.name} ({body_size:,} B)")
    print(f"CSS:  {OUT_CSS.name} ({OUT_CSS.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
