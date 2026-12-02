#!/usr/bin/env python3
"""Turns the ANDROID_KEYSTORE_BASE64 secret back into the release key file, for the "Publish Android app"
workflow. The secret is read from the environment (never from the command line), and nothing of it
is ever printed.

The text is read as it is usually pasted: plain base64 (`base64 -w0`, PowerShell's
[Convert]::ToBase64String), base64 with line breaks, Windows `certutil -encode` output (with its
-----BEGIN/END----- lines), base64url, missing `=` padding, quotes round it, a data: prefix and a
byte-order mark. If it still is not a key file, it says what the text looks like instead.

Usage: KS_B64=... android-key.py OUT_FILE   -> writes the key file and prints its type (PKCS12 or JKS)
"""
import base64
import binascii
import os
import re
import sys


def fail(msg):
    print(f'::error::{msg}')
    sys.exit(1)


def key_from_text(raw):
    """(bytes, kind) from the pasted text, or raises ValueError with what is wrong."""
    t = raw.replace('﻿', '').replace('\x00', '')  # byte-order mark; UTF-16 text pasted as bytes
    t = re.sub(r'-----(BEGIN|END)[^-\r\n]*-----', '', t)  # certutil -encode / PEM lines
    t = t.strip().strip('"\'').strip()
    t = re.sub(r'^data:[^,]*,', '', t)  # a data: URL
    t = re.sub(r'\s+', '', t)  # line breaks, spaces and tabs anywhere
    n = len(t)
    if not n:
        raise ValueError('ANDROID_KEYSTORE_BASE64 is empty.')
    if re.fullmatch(r'[\w .-]{1,80}\.(txt|p12|pfx|jks|keystore|b64|base64)', raw.strip(), re.I):
        raise ValueError('ANDROID_KEYSTORE_BASE64 holds a file name, not the text inside the file. '
                         'Open key.txt, select all of its text, copy it and paste that as the secret.')
    t = t.replace('-', '+').replace('_', '/')  # base64url
    if re.search(r'[^A-Za-z0-9+/=]', t):
        raise ValueError(f'ANDROID_KEYSTORE_BASE64 ({n} characters) has characters base64 never has, '
                         'so it is not the text of key.txt. Make key.txt again (README, Android app) and paste all of it.')
    t = t.rstrip('=')
    if len(t) % 4 == 1:
        raise ValueError(f'ANDROID_KEYSTORE_BASE64 ({n} characters) is cut short: part of key.txt is missing. Copy all of it.')
    try:
        data = base64.b64decode(t + '=' * (-len(t) % 4), validate=True)
    except (binascii.Error, ValueError):
        raise ValueError('ANDROID_KEYSTORE_BASE64 is not base64. Make key.txt again (README, Android app) and paste all of it.')
    if len(data) < 600:
        raise ValueError(f'ANDROID_KEYSTORE_BASE64 is only {n} characters: a release key in base64 is a few thousand. '
                         'It looks like a password or a file name was pasted instead of the text inside key.txt.')
    if data[:4] == b'\xfe\xed\xfe\xed':
        return data, 'JKS'
    if data[:1] == b'\x30':  # a DER sequence: PKCS #12 (.p12 / .pfx), whose first bytes give its whole length
        nb = data[1] & 0x7f if data[1] & 0x80 else 0
        total = 2 + nb + int.from_bytes(data[2:2 + nb], 'big') if nb else 2 + data[1]
        if len(data) < total:
            raise ValueError(f'ANDROID_KEYSTORE_BASE64 ({n} characters) is cut short: the key file needs about '
                             f'{(total + 2) // 3 * 4} characters of base64. Copy all of key.txt and paste it again.')
        return data[:total], 'PKCS12'
    raise ValueError('ANDROID_KEYSTORE_BASE64 is base64, but not of a key file (.p12 or .jks). '
                     'Make key.txt from pakkabill-release.p12 (README, Android app).')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        fail('usage: KS_B64=... android-key.py OUT_FILE')
    try:
        data, kind = key_from_text(os.environ.get('KS_B64', ''))
    except ValueError as e:
        fail(str(e))
    with open(sys.argv[1], 'wb') as f:
        f.write(data)
    os.chmod(sys.argv[1], 0o600)
    print(kind)
