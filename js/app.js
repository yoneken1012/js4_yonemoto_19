// Open-Meteoのweathercodeを絵文字に変換
function getWeatherEmoji(code){
    if (code === 0) return "☀️";                // 快晴
    if (code >= 1 && code <= 2) return "🌤️";    // 晴れ時々曇り
    if (code === 3) return "☁️";                // 曇り
    if (code >= 61 && code <= 65) return "☂️";  // 雨
    if (code >= 71 && code <= 77) return "❄️";  // 雪
    return "🌤️";
}

// 風向 (角度) → 方角
function getWindDirection(deg) {
    if (deg >= 337.5 || deg < 22.5) return "北";
    if (deg < 67.5) return "北東";
    if (deg < 112.5) return "東";
    if (deg < 157.5) return "南東";
    if (deg < 202.5) return "南";
    if (deg < 247.5) return "南西";
    if (deg < 292.5) return "西";
    return "北西";
}

document.getElementById("search").addEventListener("click", async () => {
    const place = document.getElementById("golfCourse").value;
    const resultDiv = document.getElementById("result");

    if (!place) {
        resultDiv.textContent = "ゴルフ場名を入力してください";
        return;
    }

    try {
        // ① Nominatim : ゴルフ場名 → 緯度・経度
        const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(place)}`
        );
        const geoData = await geoRes.json();

        if (geoData.length === 0) {
            resultDiv.textContent = "場所が見つかりませんでした";
            return;
        }

        const lat = geoData[0].lat;
        const lon = geoData[0].lon;

        // ② Open-Meteo : 時間別天気+風取得
        const url =
            `https://api.open-meteo.com/v1/forecast` +
            `?latitude=${lat}` +
            `&longitude=${lon}` +
            `&hourly=temperature_2m,precipitation_probability,weathercode,windspeed_10m,winddirection_10m` +
            `&timezone=Asia/Tokyo`;

        const weatherRes = await fetch(url);
        const weatherData = await weatherRes.json();

        // デバッグ：風データが返ってきてるかconsole.logで確認
        console.log("hourly keys:", Object.keys(weatherData.hourly || {}));
        console.log("windspeed_10m sample:", weatherData.hourly?.windspeed_10m?.slice?.(0, 5));
        console.log("winddirection_10m sample:", weatherData.hourly?.winddirection_10m?.slice?.(0, 5));

        // ③ 当日5:00-17:00の天気を表示
        const now = new Date();
        const startHour = 5;
        const endHour = 17;

        let html = `<h2>${place}（5:00-17:00 時間別予報）</h2>`;

        weatherData.hourly.time.forEach((timeStr, index) => {
            const time = new Date(timeStr);

            // 今日の日付のみ対象
            const isToday =
            time.getFullYear() === now.getFullYear() &&
            time.getMonth() === now.getMonth() &&
            time.getDate() === now.getDate();

            const hour = time.getHours();

        if (isToday && hour >= startHour && hour <= endHour) {
            const temp = weatherData.hourly.temperature_2m[index];
            const rain = weatherData.hourly.precipitation_probability[index];
            const code = weatherData.hourly.weathercode[index];
            const emoji = getWeatherEmoji(code);

            const windSpeed = weatherData.hourly.windspeed_10m[index];
            const windDir = weatherData.hourly.winddirection_10m[index];
            const windText = getWindDirection(windDir);
            
            const windLine =
                (windSpeed !== null && windSpeed !== undefined)
                    ? `風：${windSpeed} km/h（${windText}）`
                    : "風：（データなし）";

            html += `
                <div style="margin-bottom:10px;">
                    <strong>${hour}:00</strong><br>
                    ${emoji}<br>
                    気温：${temp}℃<br>
                    降水確率：${rain}%<br>
                    ${windLine}
                </div>
                `;
        }
    });

        resultDiv.innerHTML = html;

    } catch (error) {
        console.error(error);
        resultDiv.textContent = "天気情報の取得に失敗しました";
    }
});