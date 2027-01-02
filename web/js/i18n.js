const DICT = {
    zh: {
        title: 'Tesla 轨迹回放', vehicle: '车辆', all: '全部车辆', from: '开始', to: '结束', show: '播放轨迹', loading: '加载中…',
        today: '今天', week: '近 7 天', month: '近 30 天', quarter: '近 90 天', year: '近一年', custom: '自定义',
        styles: '风格', camera: '镜头', garage: '车库', exportBtn: '导出分享', hud: '行车数据', privacy: '隐藏起终点',
        cinematic: '电影', follow: '跟车', overview: '全景', recentre: '回到镜头', paint: '车漆', carSize: '车身大小', music: '配乐', musicAuto: '跟随风格', musicOff: '关闭', musicWait: '点击页面任意位置后开始播放声音', volume: '音量', expMusic: '加入配乐', model: '车型', forCar: '正在设置', modelBy: '车模作者：',
        play: '播放', pause: '暂停', replay: '重播', speedLabel: '倍速',
        km: '公里', kmh: 'km/h', drives: '段行程', dist: '里程', time: '驾驶时长', battery: '电量', avg: '平均时速', max: '最高时速', climb: '累计爬升', hours: '小时',
        trips: '行程', report: '行驶报告', elevation: '海拔',
        noData: '这段时间没有行驶记录', badDate: '请选择正确的时间', orderDate: '开始时间必须早于结束时间', yearMax: '时间范围不能超过 365 天',
        loadFail: '加载失败', dbFail: '数据库连接失败，请检查配置', offline: '无法连接到服务器', noCars: '没有车辆',
        allHidden: '行程太短，隐藏起终点后没有可显示的路线。请关闭“隐藏起终点”后再试。',
        rasterNow: '矢量底图无法访问，已改用 OpenStreetMap 底图', noGl: '浏览器不支持 WebGL2，无法显示地图。请更新浏览器或开启硬件加速。',
        points: '个轨迹点', start: '选择时间范围，然后点“播放轨迹”',
        expTitle: '导出分享', format: '格式', ratio: '画面比例', length: '时长', quality: '清晰度', caption: '标题', captionPh: '例如：国庆自驾 · 杭州到黄山',
        mp4: 'MP4 视频', gif: 'GIF 动图', landscape: '横屏', portrait: '竖屏', square: '方形', sec: '秒', make: '开始生成', cancel: '取消', close: '关闭',
        rendering: '正在逐帧生成，请保持此页面打开', left: '剩余约', download: '下载', share: '分享…', again: '重新设置', saved: '生成完成',
        privacyHint: '隐去每段行程起点、终点周围至少 400 米，避免暴露住址', hudHint: '显示车速、里程和结尾的行驶报告',
        gifHint: 'GIF 没有声音，体积较大、颜色较少，聊天里发送建议用 MP4。', expFail: '导出失败', minute: '分', second: '秒', tilesSlow: '底图加载较慢，部分画面可能缺少细节',
    },
    en: {
        title: 'Tesla Trail Map', vehicle: 'Vehicle', all: 'All cars', from: 'From', to: 'To', show: 'Show trail', loading: 'Loading…',
        today: 'Today', week: '7 days', month: '30 days', quarter: '90 days', year: '1 year', custom: 'Custom',
        styles: 'Style', camera: 'Camera', garage: 'Garage', exportBtn: 'Export', hud: 'Drive data', privacy: 'Hide start & end',
        cinematic: 'Cinematic', follow: 'Follow', overview: 'Overview', recentre: 'Back to camera', paint: 'Paint', carSize: 'Car size', music: 'Music', musicAuto: 'Match style', musicOff: 'Off', musicWait: 'Sound starts after your first click on the page', volume: 'Volume', expMusic: 'Add music', model: 'Model', forCar: 'Editing', modelBy: 'Car model by',
        play: 'Play', pause: 'Pause', replay: 'Replay', speedLabel: 'Speed',
        km: 'km', kmh: 'km/h', drives: 'drives', dist: 'Distance', time: 'Drive time', battery: 'Battery', avg: 'Avg speed', max: 'Top speed', climb: 'Climb', hours: 'h',
        trips: 'Drives', report: 'Drive report', elevation: 'Elevation',
        noData: 'No drives in this period', badDate: 'Please pick a valid date and time', orderDate: 'Start must be earlier than end', yearMax: 'The range cannot exceed 365 days',
        loadFail: 'Loading failed', dbFail: 'Database connection failed, please check the configuration', offline: 'Cannot reach the server', noCars: 'No cars',
        allHidden: 'The drives are too short: nothing is left after hiding start and end. Turn off “Hide start & end” and try again.',
        rasterNow: 'Vector map unreachable, using OpenStreetMap tiles instead', noGl: 'This browser has no WebGL2, so the map cannot be shown. Update it or enable hardware acceleration.',
        points: 'points', start: 'Pick a period, then press “Show trail”',
        expTitle: 'Export', format: 'Format', ratio: 'Aspect', length: 'Length', quality: 'Quality', caption: 'Title', captionPh: 'e.g. Road trip to the mountains',
        mp4: 'MP4 video', gif: 'GIF', landscape: 'Landscape', portrait: 'Portrait', square: 'Square', sec: 's', make: 'Create', cancel: 'Cancel', close: 'Close',
        rendering: 'Rendering frame by frame, please keep this page open', left: 'about', download: 'Download', share: 'Share…', again: 'Change settings', saved: 'Done',
        privacyHint: 'Leaves out at least 400 m around every start and end, so your address stays private', hudHint: 'Speed, distance and a closing report',
        gifHint: 'GIFs are silent, larger and have fewer colours. MP4 is better for most chats.', expFail: 'Export failed', minute: 'm', second: 's', tilesSlow: 'The map loaded slowly, some frames may lack detail',
    },
};

const asked = new URLSearchParams(location.search).get('lang') || localStorage.getItem('ttm.lang');
export const state = { lang: DICT[asked] ? asked : /^zh/i.test(navigator.language) ? 'zh' : 'en' };
export const t = key => DICT[state.lang][key] ?? key;
export const pick = o => (o && typeof o === 'object' ? o[state.lang] : o);
export function setLang(lang) {
    state.lang = lang;
    localStorage.setItem('ttm.lang', lang);
    applyI18n();
}
export function applyI18n() {
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('title');
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
    for (const el of document.querySelectorAll('[data-t-title]')) { el.title = t(el.dataset.tTitle); el.ariaLabel = el.title; }
    for (const el of document.querySelectorAll('[data-t-ph]')) el.placeholder = t(el.dataset.tPh);
}
