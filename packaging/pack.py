"""Repack the already ad-hoc signed Mac app on a non-Mac host.

No compilation or signing happens here. Electron comes from its pinned official
archive. The JS and data come from the release commit. The remaining bytes
are the macOS packaging changes, including the ad-hoc signature. Validate all
unpacked files, executable bits and symlinks against the Mac-tested bundle.
"""
import base64, hashlib, json, os, stat, sys, zipfile, zlib
from pathlib import Path

ROOT = 'PoE2 Companion Mac.app/'
RES = 'Contents/Resources/'
RUNTIME = 'd080c3b05a01bd16137f2c12ab9ebf083c577757fe846844ba325bafa8e8bdf4'
BLOCK = 4096


def sha(data):
    return hashlib.sha256(data).hexdigest()


def base(runtime, name):
    rel = name.removeprefix(ROOT)
    if not name.startswith(ROOT) or '..' in Path(rel).parts or rel.startswith('/'):
        raise ValueError(name)
    if name.endswith('/'):
        return b''
    if rel.startswith(RES + 'app/'):
        return Path(rel.removeprefix(RES + 'app/')).read_bytes()
    if rel == RES + 'Electron-LICENSE.txt':
        return runtime.read('LICENSE')
    if rel == RES + 'LICENSES.chromium.html':
        return runtime.read('LICENSES.chromium.html')
    if '/_CodeSignature/' in rel:
        return b''
    return runtime.read('Electron.app/' + rel)


def identity(archive):
    result = {}
    for entry in archive.infolist():
        if entry.filename in result:
            raise ValueError('duplicate path')
        result[entry.filename] = [entry.external_attr >> 16, sha(archive.read(entry))]
    return sha(json.dumps(result, sort_keys=True).encode())


def capture(runtime, archive, out):
    files = []
    for entry in archive.infolist():
        name = entry.filename
        original = base(runtime, name)
        signed = archive.read(entry)
        changes = {}
        if signed != original:
            if name.startswith(ROOT + RES + 'app/'):
                raise ValueError('local source differs from release ' + name)
            for n in range(0, len(signed), BLOCK):
                part = signed[n:n+BLOCK]
                if original[n:n+BLOCK] != part:
                    changes[n] = base64.b64encode(part).decode()
        files.append([name, entry.external_attr >> 16, len(signed), sha(signed), changes])
    out.write_bytes(zlib.compress(json.dumps(files, separators=(',', ':')).encode(), 9))
    print('Mac bundle identity', identity(archive))


def pack(runtime, metadata, output, expected):
    with zipfile.ZipFile(output, 'w') as archive:
        for name, mode, size, wanted, changes in json.loads(zlib.decompress(metadata.read_bytes())):
            data = bytearray(base(runtime, name)[:size])
            for offset, part in changes.items():
                pos = int(offset)
                data[pos:pos+BLOCK] = base64.b64decode(part, validate=True)
            if len(data) != size or sha(data) != wanted:
                raise ValueError('file mismatch: ' + name)
            entry = zipfile.ZipInfo(name, (2026, 12, 16, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = (mode << 16) | (16 if stat.S_ISDIR(mode) else 0)
            archive.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(output) as final:
        if identity(final) != expected:
            raise ValueError('bundle identity mismatch')
        print('Mac bundle identity verified', expected)


if __name__ == '__main__':
    method, runtime_path, info, zip_path, *extra = sys.argv[1:]
    if sha(Path(runtime_path).read_bytes()) != RUNTIME:
        raise ValueError('Electron checksum mismatch')
    with zipfile.ZipFile(runtime_path) as runtime:
        if method == 'capture':
            with zipfile.ZipFile(zip_path) as signed:
                capture(runtime, signed, Path(info))
        elif method == 'pack':
            pack(runtime, Path(info), zip_path, extra[0])
        else:
            raise ValueError(method)
