#!/usr/bin/env bash
# Ujian dalam emulator: terima data, sahkan simpanan, tangkap skrin
set -ux
P=io.github.shenmui825.treadmill.widget
adb install -r out/widget-treadmill.apk
W=$(( $(date +%s) * 1000 )); L=$(( W - 86400000 ))
adb logcat -c
adb shell "am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'treadmillwidget://kemas?m=85&gm=150&n=2&gs=3&w=$W&l=$L&p=Interval%20Lari%2025%20min'"
sleep 4
adb shell am start -W -n $P/w.Main; sleep 5
adb exec-out screencap -p > out/1-data.png
adb shell "am start -W -a android.intent.action.VIEW -d 'treadmillwidget://kemas?m=abc'"; sleep 3
adb shell am start -W -n $P/w.Main; sleep 3; adb exec-out screencap -p > out/2-rosak.png
adb shell input keyevent HOME; sleep 2
adb shell am start -W -n $P/w.Main; sleep 2
adb shell uiautomator dump /sdcard/u.xml; adb shell cat /sdcard/u.xml > out/u.xml
B=$(grep -o 'text="[^"]*Pasang widget"[^>]*bounds="[^"]*"' -i out/u.xml | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); set -- $B
[ $# -ge 4 ] && adb shell input tap $(( ($1+$3)/2 )) $(( ($2+$4)/2 )); sleep 5
adb exec-out screencap -p > out/3-pin.png
adb shell uiautomator dump /sdcard/u.xml; adb shell cat /sdcard/u.xml > out/u2.xml
B=$(grep -o 'text="Add[^"]*"[^>]*bounds="[^"]*"' -i out/u2.xml | tail -1 | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); set -- $B
[ $# -ge 4 ] && adb shell input tap $(( ($1+$3)/2 )) $(( ($2+$4)/2 )); sleep 4
adb shell input keyevent HOME; sleep 4; adb exec-out screencap -p > out/4-home.png
adb shell input swipe 900 1000 100 1000 200; sleep 3; adb exec-out screencap -p > out/5-home2.png
adb shell dumpsys appwidget | grep -A6 "$P" | head -40
adb logcat -d -b crash > out/crash.txt; cat out/crash.txt
! grep -q "$P" out/crash.txt
