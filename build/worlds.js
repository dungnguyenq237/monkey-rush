export const worlds = [
    { name: 'Jade Jungle', runner: 'Wanderer', color: '#9ccc78', land: '#384640', trim: '#a3b459', weather: 'Nắng sớm', clue: 'Vượt rừng rậm, né đòn của Phi Vũ và Bích Lân. Giữ khiên để sống sót.', hazards: [0, 1, 2] },
    { name: 'Emerald Ruins', runner: 'Amber Dune Sentinel', color: '#bad296', land: '#47574b', trim: '#98b270', weather: 'Sương nhẹ', clue: 'Những bẫy gai đầu tiên xuất hiện giữa các cổng đá.', hazards: [2, 3, 0] },
    { name: 'Blazing Volcano', runner: 'Volcanic Raider', color: '#ff966c', land: '#53313c', trim: '#ea8153', weather: 'Tàn lửa', clue: 'Đá lăn lao về phía bạn. Canh bước nhảy sớm hơn.', hazards: [4, 0, 3] },
    { name: 'Moonlit Lakes', runner: 'Azure Nomad', color: '#96bbff', land: '#273d56', trim: '#78aba9', weather: 'Đêm trăng', clue: 'Dùng cú nhảy thứ hai để qua những nhịp cầu đứt.', hazards: [1, 2, 3] },
    { name: 'Gilded Forge', runner: 'Golden Alchemist', color: '#f3c267', land: '#624936', trim: '#e1a453', weather: 'Khói đồng', clue: 'Vượt bẫy trong lò rèn. Khiên đỡ được một lần va chạm.', hazards: [4, 3, 2] },
    { name: 'Spirit Grove', runner: 'Spirit Warden', color: '#f7a5c4', land: '#493f53', trim: '#be8aa6', weather: 'Mưa hoa', clue: 'Nhặt nam châm để hút chuối dọc đường chạy.', hazards: [1, 3, 0] },
    { name: 'Sky Cliffs', runner: 'Wind Blade', color: '#aedcf2', land: '#425768', trim: '#a4ba79', weather: 'Gió núi', clue: 'Giữ nút nhảy lâu hơn để vượt các đảo nổi.', hazards: [0, 2, 3] },
    { name: 'Bone Desert', runner: 'Bone Hunter', color: '#e2b18b', land: '#6a504b', trim: '#d3a876', weather: 'Bụi cát', clue: 'Bãi gai và đá lăn xen nhau giữa những cồn cát.', hazards: [3, 4, 0] },
    { name: 'Mecha Canyon', runner: 'Mecha Pilgrim', color: '#72eadb', land: '#364a51', trim: '#67b7ac', weather: 'Hơi nước', clue: 'Ngọc cuồng nộ giúp bạn phá vật cản trong vài giây.', hazards: [4, 2, 3] },
    { name: 'Lotus Sanctum', runner: 'Lotus Blaze', color: '#f399da', land: '#54384f', trim: '#cb7ca4', weather: 'Cánh sen', clue: 'Tận dụng siêu nhảy để vượt các hố dài.', hazards: [1, 3, 4] },
    { name: 'Thunder Peak', runner: 'Thunder Apostle', color: '#a9b8ff', land: '#363a53', trim: '#8799d6', weather: 'Mưa giông', clue: 'Chinh phục đỉnh cuối để mở chế độ chạy vô tận.', hazards: [4, 3, 2] }
];
export const targetFor = (stage) => 400 + stage * 35;
export const pad = (n) => String(n).padStart(2, '0');
export const asset = (name) => './assets/' + name + '.webp';
export const landscape = (stage) => asset(stage === 0 ? 'jade-valley' : 'scene-' + stage);
