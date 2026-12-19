#!/usr/bin/env bash
# Ujian dalam emulator: terima data, sahkan simpanan, tangkap skrin
set -ux
P=io.github.shenmui825.treadmill.widget
adb install -r out/widget-treadmill.apk
W=$(( $(date +%s) * 1000 )); L=$(( W - 86400000 ))
adb logcat -c
adb shell "am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'treadmillwidget://kemas?m=105&gm=150&n=4&gs=5&w=$W&l=$L&p=Interval%20Lari%2025%20min&d=29&b=70.4,70.9,69.1,69.8,70.8'"
sleep 4
for h in 236 190 120; do adb shell am force-stop $P; adb shell am start -W -n $P/w.Main --ei h $h; sleep 3; adb exec-out screencap -p > out/1-data-$h.png; done
adb shell "am start -W -a android.intent.action.VIEW -d 'treadmillwidget://kemas?m=160&gm=150&n=5&gs=5&w=$W&l=$L&p=Interval%20Lari%2025%20min'"; sleep 3
adb shell am force-stop $P; adb shell am start -W -n $P/w.Main; sleep 3; adb exec-out screencap -p > out/1b-tanpa-berat.png
adb shell "am start -W -a android.intent.action.VIEW -d 'treadmillwidget://kemas?m=105&gm=150&n=4&gs=5&w=$W&l=$L&p=Interval&d=29&b=70.4,70.9,69.1,69.8,70.8'"; sleep 3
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
for t in 0 2; do adb shell "am start -W -a android.intent.action.VIEW -d 'treadmillwidget://kemas?m=90&gm=90&n=3&gs=3&w=$W&l=$L&p=Interval&d=11&t=$t&b=70.4,70.9,69.1,69.8,70.8'"; sleep 4; adb shell input keyevent HOME; sleep 2; adb exec-out screencap -p > out/4-latar-$t.png; done
adb shell input swipe 900 1000 100 1000 200; sleep 3; adb exec-out screencap -p > out/5-home2.png
adb shell dumpsys appwidget | grep -A6 "$P" | head -40
adb logcat -d -b crash > out/crash.txt; cat out/crash.txt
! grep -q "$P" out/crash.txt
