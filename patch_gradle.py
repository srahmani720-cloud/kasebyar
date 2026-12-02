"""بعد از ساخته‌شدن پروژه‌ی اندروید، شماره‌ی نسخه و امضای نسخه‌ی نهایی را در build.gradle تنظیم می‌کند."""
import os
import re

path = os.path.join('android', 'app', 'build.gradle')
s = open(path, encoding='utf-8').read()
code = os.environ.get('VERSION_CODE', '1')
name = os.environ.get('VERSION_NAME', '1.0.0')

s, n = re.subn(r'versionCode\s+\d+', f'versionCode {code}', s, count=1)
assert n == 1, 'versionCode not found in build.gradle'
s, n = re.subn(r'versionName\s+"[^"]*"', f'versionName "{name}"', s, count=1)
assert n == 1, 'versionName not found in build.gradle'

# ۱) به نسخه‌ی release بگوییم با کلید ما امضا شود
s, n = re.subn(r'(buildTypes\s*\{\s*release\s*\{)', r'\1\n            signingConfig signingConfigs.release', s, count=1)
assert n == 1, 'release build type not found in build.gradle'

# ۲) تعریف کلید امضا، درست قبل از buildTypes
signing = '''    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_PATH"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
'''
s, n = re.subn(r'(\n)([ \t]*)buildTypes\s*\{', lambda m: '\n' + signing + m.group(2) + 'buildTypes {', s, count=1)
assert n == 1, 'buildTypes not found in build.gradle'

open(path, 'w', encoding='utf-8').write(s)
print('build.gradle patched: versionCode', code, 'versionName', name)
