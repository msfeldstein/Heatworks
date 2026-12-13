#!/usr/bin/env python3
"""Compile Game/Preview/bridge.cpp to Hall/Outdoor/sim.wasm (and Game/Preview/sim.wasm) on macOS.

Uses `HEATWORKS_ZIG` or `zig` on PATH if available; otherwise compiles with Apple clang++
(--target=wasm32-unknown-unknown) and links the single freestanding relocatable WASM object
into a standalone WebAssembly module with exported memory and 512 KiB stack.
"""
from pathlib import Path
import os
import shutil
import struct
import subprocess
import sys
import tempfile


def read_uleb(buf: bytes, i: int):
    val = 0
    shift = 0
    while True:
        b = buf[i]
        i += 1
        val |= (b & 0x7F) << shift
        if not (b & 0x80):
            return val, i
        shift += 7


def read_sleb(buf: bytes, i: int):
    val = 0
    shift = 0
    while True:
        b = buf[i]
        i += 1
        val |= (b & 0x7F) << shift
        shift += 7
        if not (b & 0x80):
            if b & 0x40:
                val |= -(1 << shift)
            return val, i


def encode_uleb(val: int) -> bytes:
    out = bytearray()
    while True:
        b = val & 0x7F
        val >>= 7
        if val:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def encode_sleb(val: int) -> bytes:
    out = bytearray()
    while True:
        b = val & 0x7F
        val >>= 7
        if (val == 0 and (b & 0x40) == 0) or (val == -1 and (b & 0x40) != 0):
            out.append(b)
            return bytes(out)
        out.append(b | 0x80)


def encode_uleb5(val: int) -> bytes:
    val &= 0xFFFFFFFF
    out = bytearray(5)
    for k in range(4):
        out[k] = (val & 0x7F) | 0x80
        val >>= 7
    out[4] = val & 0x7F
    return bytes(out)


def encode_sleb5(val: int) -> bytes:
    out = bytearray(5)
    for k in range(4):
        out[k] = (val & 0x7F) | 0x80
        val >>= 7
    out[4] = val & 0x7F
    return bytes(out)


def make_section(sec_id: int, payload: bytes) -> bytes:
    return bytes([sec_id]) + encode_uleb(len(payload)) + payload


def link_single_wasm_object(obj_bytes: bytes, stack_size: int = 524288) -> bytes:
    if obj_bytes[:8] != b"\x00asm\x01\x00\x00\x00":
        raise ValueError("Not a valid WebAssembly v1 object")

    sections = {}
    custom = {}
    i = 8
    while i < len(obj_bytes):
        sid = obj_bytes[i]
        i += 1
        sz, i = read_uleb(obj_bytes, i)
        body = obj_bytes[i : i + sz]
        i += sz
        if sid == 0:
            nl, j = read_uleb(body, 0)
            name = body[j : j + nl].decode("utf-8")
            custom[name] = body[j + nl :]
        else:
            sections[sid] = body

    # Verify there are no unexpected function imports
    if 2 in sections:
        imp = sections[2]
        cnt, j = read_uleb(imp, 0)
        for _ in range(cnt):
            ml, j = read_uleb(imp, j)
            mod = imp[j : j + ml].decode("utf-8")
            j += ml
            nl, j = read_uleb(imp, j)
            nm = imp[j : j + nl].decode("utf-8")
            j += nl
            kind = imp[j]
            j += 1
            if kind == 0:
                raise RuntimeError(f"Unsupported function import {mod}.{nm}")
            elif kind == 1:  # table
                j += 1  # elemtype
                flags, j = read_uleb(imp, j)
                _, j = read_uleb(imp, j)
                if flags & 1:
                    _, j = read_uleb(imp, j)
            elif kind == 2:  # memory
                flags, j = read_uleb(imp, j)
                _, j = read_uleb(imp, j)
                if flags & 1:
                    _, j = read_uleb(imp, j)
            elif kind == 3:  # global
                j += 2  # valtype + mut

    # Parse data segments from Section 11 (offset in object file, payload)
    data_sec = sections[11]
    seg_count, j = read_uleb(data_sec, 0)
    raw_segments = []
    for _ in range(seg_count):
        mode, j = read_uleb(data_sec, j)
        if mode != 0:
            raise RuntimeError(f"Unsupported data segment mode {mode}")
        if data_sec[j] != 0x41:
            raise RuntimeError("Expected i32.const in data segment offset")
        j += 1
        orig_off, j = read_sleb(data_sec, j)
        if data_sec[j] != 0x0B:
            raise RuntimeError("Expected end opcode in data segment offset")
        j += 1
        dlen, j = read_uleb(data_sec, j)
        payload = bytearray(data_sec[j : j + dlen])
        payload_start_in_sec = j
        j += dlen
        raw_segments.append((orig_off, payload, payload_start_in_sec))

    # Place stack at [1024, 1024 + stack_size), then data starting at 16-byte aligned data_base
    stack_top = (1024 + stack_size + 15) & ~15
    data_base = stack_top

    # Compute final linear memory addresses for each data segment
    seg_addrs = []
    mem_end = data_base
    for orig_off, payload, _ in raw_segments:
        addr = data_base + orig_off
        seg_addrs.append(addr)
        end = addr + len(payload)
        if end > mem_end:
            mem_end = end

    # Parse linking section symbols
    link_body = custom["linking"]
    ver, j = read_uleb(link_body, 0)
    if ver != 2:
        raise RuntimeError(f"Unsupported linking version {ver}")

    symbols = []
    while j < len(link_body):
        sub_id = link_body[j]
        j += 1
        sub_sz, j = read_uleb(link_body, j)
        sub = link_body[j : j + sub_sz]
        j += sub_sz
        if sub_id == 8:  # WASM_SYMBOL_TABLE
            cnt, k = read_uleb(sub, 0)
            for _ in range(cnt):
                kind = sub[k]
                k += 1
                flags, k = read_uleb(sub, k)
                undef = bool(flags & 0x10)
                explicit = bool(flags & 0x40)
                if kind in (0, 2, 4, 5):  # FUNC, GLOBAL, EVENT, TABLE
                    sidx, k = read_uleb(sub, k)
                    if not undef or explicit:
                        nl, k = read_uleb(sub, k)
                        sname = sub[k : k + nl].decode("utf-8")
                        k += nl
                    else:
                        sname = ""
                    symbols.append((kind, sidx, sname))
                elif kind == 1:  # DATA
                    nl, k = read_uleb(sub, k)
                    sname = sub[k : k + nl].decode("utf-8")
                    k += nl
                    if undef:
                        raise RuntimeError(f"Undefined data symbol {sname}")
                    seg_idx, k = read_uleb(sub, k)
                    seg_off, k = read_uleb(sub, k)
                    seg_sz, k = read_uleb(sub, k)
                    symbols.append((kind, seg_addrs[seg_idx] + seg_off, sname))
                elif kind == 3:  # SECTION
                    sidx, k = read_uleb(sub, k)
                    symbols.append((kind, sidx, ""))
                else:
                    raise RuntimeError(f"Unsupported symbol kind {kind}")

    def apply_relocs(target_buf: bytearray, reloc_bytes: bytes):
        _, rj = read_uleb(reloc_bytes, 0)
        rcnt, rj = read_uleb(reloc_bytes, rj)
        for _ in range(rcnt):
            rtype = reloc_bytes[rj]
            rj += 1
            offset, rj = read_uleb(reloc_bytes, rj)
            sym_idx, rj = read_uleb(reloc_bytes, rj)
            addend = 0
            if rtype in (3, 4, 5, 13, 14):
                addend, rj = read_sleb(reloc_bytes, rj)
            kind, val, sname = symbols[sym_idx]
            if rtype == 0:  # R_WASM_FUNCTION_INDEX_LEB
                target_buf[offset : offset + 5] = encode_uleb5(val)
            elif rtype == 3:  # R_WASM_MEMORY_ADDR_LEB
                target_buf[offset : offset + 5] = encode_uleb5(val + addend)
            elif rtype == 4:  # R_WASM_MEMORY_ADDR_SLEB
                target_buf[offset : offset + 5] = encode_sleb5(val + addend)
            elif rtype == 5:  # R_WASM_MEMORY_ADDR_I32
                target_buf[offset : offset + 4] = struct.pack("<I", (val + addend) & 0xFFFFFFFF)
            elif rtype == 7:  # R_WASM_GLOBAL_INDEX_LEB
                target_buf[offset : offset + 5] = encode_uleb5(val)
            else:
                raise RuntimeError(f"Unsupported relocation type {rtype} for symbol {sname}")

    # Apply relocations to CODE section
    code_buf = bytearray(sections[10])
    if "reloc.CODE" in custom:
        apply_relocs(code_buf, custom["reloc.CODE"])

    # Apply relocations to DATA section (in original section byte coordinates before re-encoding offsets)
    if "reloc.DATA" in custom:
        data_buf = bytearray(data_sec)
        apply_relocs(data_buf, custom["reloc.DATA"])
        # Extract relocated payloads back out
        new_segments = []
        for idx, (orig_off, payload, start_off) in enumerate(raw_segments):
            new_segments.append((seg_addrs[idx], bytes(data_buf[start_off : start_off + len(payload)])))
    else:
        new_segments = [(seg_addrs[idx], bytes(p)) for idx, (_, p, _) in enumerate(raw_segments)]

    # Build new Data section (Section 11) with relocated linear memory offsets
    new_data = bytearray()
    new_data += encode_uleb(len(new_segments))
    for addr, payload in new_segments:
        new_data.append(0)  # active segment, memory 0
        new_data.append(0x41)  # i32.const
        new_data += encode_sleb(addr)
        new_data.append(0x0B)  # end
        new_data += encode_uleb(len(payload))
        new_data += payload

    # Table section (Section 4): 1 funcref table (min 1)
    table_sec = bytes([1, 0x70, 0x00, 1])

    # Memory section (Section 5): 1 memory with initial pages covering stack + data + 1 extra page
    pages = (mem_end + 65535) // 65536 + 1
    mem_sec = bytes([1, 0x00]) + encode_uleb(pages)

    # Global section (Section 6): global 0 = mutable i32 __stack_pointer initialized to stack_top
    glob_sec = bytes([1, 0x7F, 0x01, 0x41]) + encode_sleb(stack_top) + bytes([0x0B])

    # Export section (Section 7): copy existing exports and add "memory" (kind 2, idx 0)
    orig_exp = sections[7]
    exp_cnt, ej = read_uleb(orig_exp, 0)
    new_exp = bytearray()
    new_exp += encode_uleb(exp_cnt + 1)
    new_exp += orig_exp[ej:]
    mem_name = b"memory"
    new_exp += encode_uleb(len(mem_name)) + mem_name + bytes([0x02, 0x00])

    # Assemble final WASM module in canonical section order
    out = bytearray(b"\x00asm\x01\x00\x00\x00")
    out += make_section(1, sections[1])  # Type
    out += make_section(3, sections[3])  # Function
    out += make_section(4, table_sec)    # Table
    out += make_section(5, mem_sec)      # Memory
    out += make_section(6, glob_sec)     # Global
    out += make_section(7, bytes(new_exp))  # Export
    if 12 in sections:
        out += make_section(12, sections[12])  # DataCount
    out += make_section(10, bytes(code_buf))   # Code
    out += make_section(11, bytes(new_data))   # Data
    return bytes(out)


def build_wasm(repo_root: Path, outputs: list[Path]):
    bridge = repo_root / "Game" / "Preview" / "bridge.cpp"
    zig = os.environ.get("HEATWORKS_ZIG") or shutil.which("zig")
    if zig:
        first = outputs[0]
        first.parent.mkdir(parents=True, exist_ok=True)
        cmd = [
            zig, "c++", "-target", "wasm32-freestanding", "-nostdlib",
            "-Wl,--no-entry", "-Wl,--export-memory", "-Wl,-z,stack-size=524288",
            "-O2", "-g0", "-fno-exceptions", "-fno-rtti", "-fno-builtin",
            "-o", str(first), str(bridge),
        ]
        subprocess.run(cmd, check=True)
        wasm_bytes = first.read_bytes()
    else:
        with tempfile.TemporaryDirectory() as tmp:
            obj_path = Path(tmp) / "bridge.o"
            cmd = [
                "clang++", "--target=wasm32-unknown-unknown", "-std=c++17",
                "-nostdlib", "-O2", "-g0", "-fno-exceptions", "-fno-rtti",
                "-fno-builtin", "-c", str(bridge), "-o", str(obj_path),
            ]
            subprocess.run(cmd, check=True)
            wasm_bytes = link_single_wasm_object(obj_path.read_bytes())

    for out_path in outputs:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(wasm_bytes)
        print(f"Built {out_path} ({len(wasm_bytes):,} bytes)")


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    targets = [
        root / "Hall" / "Outdoor" / "sim.wasm",
        root / "Game" / "Preview" / "sim.wasm",
    ]
    if len(sys.argv) > 1:
        targets = [Path(p).resolve() for p in sys.argv[1:]]
    build_wasm(root, targets)
