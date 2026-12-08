import { worlds } from './worlds.js';
// Shuffle with a dedicated RNG so collecting an item cannot change the itinerary.
export class Itinerary {
    constructor(seed) {
        this.remaining = [];
        this.state = (seed ^ 0xa511e9b3) >>> 0;
        this.refill(0, true);
    }
    refill(last, first = false) {
        this.remaining = worlds.map((_, i) => i).filter(i => !first || i !== last);
        for (let i = this.remaining.length - 1; i > 0; i--) {
            this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0;
            const j = Math.floor(this.state / 4294967296 * (i + 1));
            [this.remaining[i], this.remaining[j]] = [this.remaining[j], this.remaining[i]];
        }
        const end = this.remaining.length - 1;
        if (this.remaining[end] === last)
            [this.remaining[end], this.remaining[0]] = [this.remaining[0], this.remaining[end]];
    }
    draw(last) { if (!this.remaining.length)
        this.refill(last); return this.remaining.pop(); }
}
export const disciplines = [
    { mini: 'Phi Vũ', main: 'Bích Lân', element: 'Ngọc', skill: 'Thiết bổng', talent: 'vault', stride: 109, lean: .07, pitch: 1 },
    { mini: 'Bọ Ngựa Cổ Thành', main: 'Thạch Hầu', element: 'Cổ ấn', skill: 'Nhật luân', talent: 'guard', stride: 100, lean: .03, pitch: .84 },
    { mini: 'Hỏa Tích', main: 'Tê Giác Dung Nham', element: 'Hắc diệm', skill: 'Chấn dung nham', talent: 'smash', stride: 116, lean: .10, pitch: .64 },
    { mini: 'Nguyệt Hạc', main: 'Long Quy', element: 'Nguyệt triều', skill: 'Lướt sóng', talent: 'glide', stride: 112, lean: .05, pitch: 1.24 },
    { mini: 'Kim Lang', main: 'Tượng Lò Đồng', element: 'Hoàng kim', skill: 'Bình tụ kim', talent: 'magnet', stride: 96, lean: .08, pitch: .92 },
    { mini: 'Hồ Ly Anh Đào', main: 'Lộc Thần', element: 'Đào linh', skill: 'Linh phù', talent: 'ward', stride: 104, lean: .035, pitch: 1.36 },
    { mini: 'Phong Ưng', main: 'Sư Ưng Mây', element: 'Cuồng phong', skill: 'Song phong đao', talent: 'dash', stride: 129, lean: .13, pitch: 1.38 },
    { mini: 'Linh Cẩu Nanh Trắng', main: 'Hổ Hóa Thạch', element: 'Cốt nha', skill: 'Nanh săn', talent: 'hunt', stride: 119, lean: .12, pitch: .76 },
    { mini: 'Bọ Cạp Đồng', main: 'Cơ Hầu Lõi Ngọc', element: 'Điện cơ', skill: 'Xung phản lực', talent: 'repel', stride: 101, lean: .05, pitch: .70 },
    { mini: 'Hạc Hồng Liên', main: 'Kim Sư Liên Hoa', element: 'Hồng liên', skill: 'Liên hoa nở', talent: 'bloom', stride: 108, lean: .045, pitch: 1.42 },
    { mini: 'Dơi Lôi Đao', main: 'Kỳ Lân Lôi Đỉnh', element: 'Lôi quang', skill: 'Thiên lôi', talent: 'bolt', stride: 123, lean: .11, pitch: 1.12 }
];
// In encounter order: travelling blade, falling pair, return blade,
// ground wave, marked eruption, two-lane curtain.
export const techniques = [
    ['Liêm vũ', 'Lông xuyên đá', 'Hồi nhận', 'Địa triều', 'Sừng trồi', 'Thiên miện'],
    ['Liêm cánh ngọc', 'Song trụ cổ', 'Nhật luân hồi', 'Bước thạch hầu', 'Cổ trụ thức tỉnh', 'Cổng mặt trời'],
    ['Vuốt hắc diệm', 'Mưa hắc thạch', 'Liềm tro tàn', 'Sóng dung nham', 'Miệng núi lửa', 'Tường hỏa sơn'],
    ['Nguyệt nhận', 'Lông băng', 'Trăng khuyết hồi', 'Triều long quy', 'Mạch nước bạc', 'Mành nguyệt triều'],
    ['Răng cưa đồng', 'Đinh tán nóng', 'Luân xa lò rèn', 'Búa xung kích', 'Trụ đúc đồng', 'Cửa lò luyện'],
    ['Phi diệp', 'Song linh phù', 'Lá triệu hồi', 'Rễ anh đào', 'Cành phong ấn', 'Màn hoa tế'],
    ['Vũ nhận', 'Song lông ưng', 'Phong hoàn', 'Sóng cánh sư ưng', 'Vòi gió', 'Thiên phong trận'],
    ['Liềm hóa thạch', 'Răng nanh rơi', 'Cốt hoàn', 'Địa chấn nanh hổ', 'Xương sườn trồi', 'Lồng cốt nha'],
    ['Cưa phản lực', 'Đinh điện từ', 'Bánh đà hồi', 'Pít-tông xung kích', 'Cọc dẫn điện', 'Lưới lõi ngọc'],
    ['Liên nhận', 'Song gai sen', 'Đài sen hồi', 'Kim sư khai hoa', 'Hồng liên phá thổ', 'Liên hoa trận'],
    ['Lưỡi sét', 'Song lôi thương', 'Lôi luân', 'Sóng điện trường', 'Cột thu lôi', 'Thiên lôi trận']
];
