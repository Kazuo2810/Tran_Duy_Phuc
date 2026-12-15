'use strict';

const element = id => document.getElementById(id);
const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const percentage = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });

function options(select, pairs) {
    select.replaceChildren(...pairs.map(([value, label]) => new Option(label, value)));
}

function line(text) {
    const row = document.createElement('p');
    row.textContent = text;
    return row;
}

function metrics(rows) {
    const list = document.createElement('dl');
    list.className = 'guest-metrics';
    for (const [label, value] of rows) {
        const pair = document.createElement('div');
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = label;
        description.textContent = value;
        pair.append(term, description);
        list.append(pair);
    }
    return list;
}

function classifyIris(model, measurements) {
    const scaled = measurements.map((value, i) => (value - model.mean[i]) / model.scale[i]);
    const kernels = model.vectors.map(vector => {
        const distance = vector.reduce((sum, value, i) => sum + (value - scaled[i]) ** 2, 0);
        return Math.exp(-model.gamma * distance);
    });
    const offsets = [0];
    for (const count of model.counts) offsets.push(offsets.at(-1) + count);

    // scikit-learn's multiclass SVC uses one vote per pair of classes.
    const votes = model.labels.map(() => 0);
    let pair = 0;
    for (let first = 0; first < votes.length; first++) {
        for (let second = first + 1; second < votes.length; second++) {
            let margin = model.intercept[pair++];
            for (let i = offsets[first]; i < offsets[first + 1]; i++) {
                margin += model.dual[second - 1][i] * kernels[i];
            }
            for (let i = offsets[second]; i < offsets[second + 1]; i++) {
                margin += model.dual[first][i] * kernels[i];
            }
            votes[margin > 0 ? first : second]++;
        }
    }
    return model.labels[votes.indexOf(Math.max(...votes))];
}

function setupIris(model) {
    const form = element('iris-form');
    const sample = element('iris-sample');
    const result = element('iris-result');
    const inputs = [...form.querySelectorAll('input')];
    options(sample, [
        ...model.labels.map((name, index) => [index, 'Iris ' + name]),
        ['custom', 'Số đo tự nhập'],
    ]);
    function fill() {
        if (sample.value !== 'custom') {
            model.examples[Number(sample.value)].forEach((value, index) => {
                inputs[index].value = value;
            });
        }
        result.replaceChildren();
    }
    sample.addEventListener('change', fill);
    for (const input of inputs) {
        input.addEventListener('input', () => {
            sample.value = 'custom';
            result.replaceChildren();
        });
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        const prediction = classifyIris(model, inputs.map(input => input.valueAsNumber));
        result.replaceChildren(line('Kết quả phân loại · Iris ' + prediction));
    });
    fill();
}

function setupWdbc(data) {
    const sample = element('wdbc-sample');
    const model = element('wdbc-model');
    const result = element('wdbc-result');
    const features = element('wdbc-features');
    const labels = ['Ác tính', 'Lành tính'];
    options(sample, data.samples.map((entry, index) => [index, 'Mẫu #' + entry.row]));
    options(model, Object.entries(data.models));
    function show() {
        const entry = data.samples[Number(sample.value)];
        const [prediction, malignant] = entry.predictions[model.value];
        result.replaceChildren(
            line('SVM ' + data.models[model.value] + ' · ' + labels[prediction]),
            metrics([
                ['Nhãn trong tập WDBC', labels[entry.label]],
                ['Xác suất mô hình cho lớp ác tính', percentage.format(malignant)],
            ]),
        );
        features.querySelector('dl').replaceWith(metrics(Object.entries(entry.features)));
        features.hidden = false;
    }
    sample.addEventListener('change', show);
    model.addEventListener('change', show);
    show();
}

function setupForecast(cases) {
    const station = element('forecast-station');
    const hours = element('forecast-hours');
    const choice = element('forecast-case');
    const result = element('forecast-result');
    const stations = [...new Set(cases.map(item => item.station))].sort();
    const horizons = [...new Set(cases.map(item => item.hours))].sort((a, b) => a - b);
    const timeLabel = value => value.replace('T', ' ').slice(0, 16);
    const amount = value => decimal.format(value) + ' µg/m³';
    let matches = [];
    options(station, stations.map(name => [name, name]));
    options(hours, horizons.map(value => [value, value + ' giờ']));
    function show() {
        const row = matches[Number(choice.value)];
        result.replaceChildren(
            line('Kết quả tại ' + timeLabel(row.forecast_time)),
            metrics([
                ['PM2.5 lúc quan trắc', amount(row.observed_pm25)],
                ['Dự báo Ridge', amount(row.ridge_pm25)],
                ['Dự báo Random Forest', amount(row.forest_pm25)],
                ['Số đo thực tế sau ' + row.hours + ' giờ', amount(row.actual_pm25)],
            ]),
        );
    }
    function update() {
        matches = cases.filter(item => item.station === station.value && item.hours === Number(hours.value));
        options(choice, matches.map((item, index) => [index, timeLabel(item.observation_time)]));
        choice.disabled = matches.length === 0;
        if (matches.length) show();
        else result.replaceChildren(line('Chưa có ca mẫu cho lựa chọn này.'));
    }
    station.addEventListener('change', update);
    hours.addEventListener('change', update);
    choice.addEventListener('change', show);
    update();
}

function setupMovies(movies) {
    const seed = element('movies-seed');
    const result = element('movies-result');
    options(seed, movies.map((movie, index) => [index, movie.title]));
    function show() {
        const list = document.createElement('ol');
        for (const [title, genres] of movies[Number(seed.value)].items) {
            const item = document.createElement('li');
            const detail = document.createElement('small');
            detail.textContent = genres.replaceAll('|', ' · ');
            item.append(title, detail);
            list.append(item);
        }
        result.replaceChildren(list);
    }
    seed.addEventListener('change', show);
    show();
}

async function start() {
    const status = element('guest-status');
    try {
        const response = await fetch('assets/guest-data.json?v=1', { credentials: 'omit' });
        if (!response.ok) throw new Error('Demo data: HTTP ' + response.status);
        const data = await response.json();
        setupIris(data.iris);
        setupWdbc(data.wdbc);
        setupForecast(data.forecast);
        setupMovies(data.movies);
        for (const fieldset of document.querySelectorAll('form fieldset')) fieldset.disabled = false;
        status.hidden = true;
    } catch (error) {
        console.error(error);
        status.textContent = 'Chưa tải được dữ liệu demo. Tải lại trang hoặc mở ứng dụng đầy đủ bên dưới.';
    }
}

start();
