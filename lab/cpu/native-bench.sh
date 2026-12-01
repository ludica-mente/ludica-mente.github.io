#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
work="${RUNNER_TEMP:-/tmp}/ludi-cpu-native"
mkdir -p "$work/logs"
cd "$work"
rev="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["llamaCppRevision"])' "$root/candidate.json")"
url="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["url"])' "$root/candidate.json")"
sha="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["sha256"])' "$root/candidate.json")"
cap="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["maxBytes"])' "$root/candidate.json")"
git init llama
git -C llama remote add origin https://github.com/ggml-org/llama.cpp.git
git -C llama fetch --depth=1 origin "$rev"
git -C llama checkout --detach FETCH_HEAD
test "$(git -C llama rev-parse HEAD)" = "$rev"
# No GPU, no AVX2/FMA/F16C/BMI2, no native tuning or downloads in engine.
cmake -S llama -B build -DCMAKE_BUILD_TYPE=Release -DGGML_NATIVE=OFF -DGGML_AVX2=OFF -DGGML_AVX=OFF -DGGML_FMA=OFF -DGGML_F16C=OFF -DGGML_BMI2=OFF -DGGML_CUDA=OFF -DGGML_VULKAN=OFF -DGGML_METAL=OFF -DLLAMA_CURL=OFF -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_SERVER=OFF > logs/configure.txt 2>&1
cmake --build build --target llama-bench llama-cli -j 2 > logs/build.txt 2>&1
grep -E '^(GGML_(NATIVE|AVX2|AVX|FMA|F16C|BMI2|CUDA|VULKAN|METAL)|LLAMA_CURL):BOOL=OFF$' build/CMakeCache.txt | tee logs/flags.txt
test "$(wc -l < logs/flags.txt)" -eq 10
curl --fail --location --proto '=https' --proto-redir '=https' --max-filesize "$cap" --max-time 240 --retry 1 "$url" -o model.gguf
test "$(stat -c%s model.gguf)" -le "$cap"
echo "$sha  model.gguf" | sha256sum -c -
stat -c 'bytes=%s' model.gguf | tee logs/model.txt
sha256sum model.gguf | tee -a logs/model.txt
# New network namespace with no external interfaces. Model execution is unprivileged.
offline=(sudo unshare --net -- setpriv --reuid "$(id -u)" --regid "$(id -g)" --clear-groups)
"${offline[@]}" python3 -c 'import socket; s=socket.socket(); s.settimeout(1); assert s.connect_ex(("1.1.1.1",443)) != 0; assert set(socket.if_nameindex()) == {(1,"lo")}; print("LUDI_CPU_NETWORK_ISOLATED")' | tee logs/isolation.txt
ok=0
for mib in 512 1024 1536 2048 3072 4096; do
  set +e
  "${offline[@]}" timeout --kill-after=5s 90s prlimit --as="$((mib*1024*1024))" -- /usr/bin/time -v -o "$work/logs/rss-$mib.txt" "$work/build/bin/llama-bench" -m "$work/model.gguf" -ngl 0 -t 1 -p 32 -n 8 -b 32 -ub 32 -r 1 -o json > "logs/bench-$mib.json" 2> "logs/bench-$mib.stderr"
  status=$?
  set -e
  if test "$status" -eq 0; then
    if python3 -c 'import json,sys; a=json.load(open(sys.argv[1])); assert any(x.get("n_gen",0)>0 and x.get("avg_ts",0)>0 for x in a)' "logs/bench-$mib.json"; then ok=$((ok+1)); else status=99; fi
  fi
  printf 'LUDI_CPU_PROFILE address_space_mib=%s exit=%s\n' "$mib" "$status" | tee -a logs/profiles.txt
done
test "$ok" -gt 0
# English-first model: PT-BR output is exploratory, not a clinical/editorial assessment.
"${offline[@]}" timeout --kill-after=5s 90s prlimit --as=2147483648 -- /usr/bin/time -v -o "$work/logs/portuguese-rss.txt" "$work/build/bin/llama-cli" -m "$work/model.gguf" -ngl 0 -t 1 -c 256 -b 32 -ub 32 -n 8 --temp 0 --seed 42 --no-conversation --no-display-prompt -p $'<|im_start|>user\nEscolha somente 1 ou 2. Tema: rotina. 1: horários e organização. 2: cores de flores.<|im_end|>\n<|im_start|>assistant\n' > logs/portuguese.txt 2> logs/portuguese.stderr
test -s logs/portuguese.txt
cat logs/profiles.txt logs/portuguese.txt
