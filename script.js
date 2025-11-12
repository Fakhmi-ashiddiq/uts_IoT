async function loadMonitoring() {
    try {
        const res = await fetch("/api/data_summary");
        const data = await res.json();

        document.getElementById("suhumax").innerText = data.suhumax;
        document.getElementById("suhumin").innerText = data.suhumin;
        document.getElementById("suhurata").innerText = data.suhurata;

        let html = "";
        data.nilai_suhu_max_humid_max.flat().forEach(row => {
            html += `
                <tr>
                    <td>${row.idx}</td>
                    <td>${row.suhu}</td>
                    <td>${row.humid}</td>
                    <td>${row.kecerahan}</td>
                    <td>${row.timestamp}</td>
                </tr>
            `;
        });

        document.getElementById("table-max").innerHTML = html;

    } catch (e) {
        console.error(e);
    }
}

// auto refresh tiap 3 detik
loadMonitoring();
setInterval(loadMonitoring, 3000);
