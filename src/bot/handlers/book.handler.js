const BasketModel = require("../../model/Basket.model");
const BookModel = require("../../model/Book.model");
const UserModel = require("../../model/User.model");
const { bot } = require("../bot");
const { adminKeyboard, userKeyboard } = require("../menu/keyboard");

const sendBooktoAdmin = async (chatId, bookId) => {
    try {
        // ⬇️ Eng eski buyurtma birinchi, eng yangi oxirida bo‘ladi
        const book = await BookModel.findOne({ _id: bookId })
            .populate('products.product', { title: 1, price: 1 })
            .sort({ createdAt: 1 });  // ⬅️ bu joyga e'tibor bering

        if (!book) {
            await bot.sendMessage(chatId, "📭 Hozircha hech qanday buyurtma yo‘q");
            return;
        }

        let productText = '';
        let total = 0;

        for (const item of book.products) {
            const sum = item.product.price * item.count;
            total += sum;
            productText += `📌 <b>${item.product.title}</b>\n` +
                `🧮 Soni: ${item.count} ta\n` +
                `💵 Narxi: ${item.product.price} so'm\n` +
                `📊 Jami: ${sum} so'm\n\n`;
        }

        const bookInfo =
            `📝 <b>Buyurtma ID:</b> ${book._id}\n` +
            `📍 <b>Manzil:</b> ${book.location}\n` +
            `📞 <b>Telefon:</b> ${book.phone}\n` +
            `🚚 <b>Yetkazish:</b> ${book.delivering}\n` +
            `💳 <b>To'lov turi:</b> ${book.payment_type}\n` +
            `📦 <b>Status:</b> ${book.status}\n` +
            `💰 <b>Umumiy summa:</b> ${total} so'm\n\n` +
            `📦 <b>Mahsulotlar:</b>\n${productText}`;

        await bot.sendMessage(chatId, bookInfo, {
            parse_mode: 'HTML',
            reply_markup: {
                inline_keyboard: [
                    [{ text: "Qabul qilindi", callback_data: `book_receive-${book._id}` }],
                    [{ text: "Tayyorlanmoqda", callback_data: `book_preparing-${book._id}` }],
                    [{ text: "Yetkazilmoqda", callback_data: `book_delivering-${book._id}` }],
                ]
            }
        });
    } catch (err) {
        console.error("sendBooktoAdmin error:", err);
        await bot.sendMessage(chatId, "⚠️ Buyurtmalarni ko‘rsatishda xatolik yuz berdi");
    }
};

const bookHandler = async (chatId, msg) => {
    try {
        const basket = await BasketModel.findOne({ chatId });
        const user = await UserModel.findOne({ chatId })
        const admin = await UserModel.findOne({ admin: true });
        if (basket) {
            const newBook = await BookModel.create({ chatId, products: basket.products, phone: user.phone });
            await BasketModel.findOneAndDelete({ chatId });
            await UserModel.updateOne({ chatId }, { action: 'order_delivering', tempBookId: newBook._id });
            bot.sendMessage(chatId, "Yetkazib berilsinimi yoki olib ketasizmi", {
                reply_markup: {
                    keyboard: [
                        [{ text: '🚚 Yetkazib berish' }, { text: '🏃 Olib ketish' }]
                    ],
                    resize_keyboard: true,
                    one_time_keyboard: false
                }
            });
        }

        if (msg.text) {
            switch (user.action) {
                case 'order_delivering':
                    await BookModel.findByIdAndUpdate(user.tempBookId, { delivering: msg.text });
                    await UserModel.updateOne({ chatId }, { action: 'order_payment_type' });
                    bot.sendMessage(chatId, "Naqd to'laysinmi yoki karta orqali", {
                        reply_markup: {
                            keyboard: [
                                [{ text: '💵 Naqd' }, { text: '💳 Karta orqali' }]
                            ],
                            resize_keyboard: true,
                            one_time_keyboard: true
                        }
                    });
                    break;

                case 'order_payment_type':
                    const book = await BookModel.findOne({ chatId });
                    await BookModel.findByIdAndUpdate(user.tempBookId, { payment_type: msg.text });
                    await UserModel.updateOne({ chatId }, { action: 'order_location' });
                    bot.sendMessage(chatId, "Manzilingizni yozing MFY, ko'cha, uy raqami");
                    break;

                case 'order_location':
                    const newBook = await BookModel.findByIdAndUpdate(user.tempBookId, { location: msg.text }, { new: true });
                    await UserModel.updateOne({ chatId }, { action: 'menu' });
                    // await bot.sendContact(chatId, '+998774779844', "To'lqinxon");
                    sendBooktoAdmin(admin.chatId, newBook._id)
                    await bot.sendMessage(chatId, "Buyurtmangiz qabul qilindi sizga aloqaga chiqamiz")
                    await bot.sendMessage(chatId, `Menyuni tanlang,${user.admin ? "Admin" : user.name}`, {
                        reply_markup: {
                            keyboard: user.admin ? adminKeyboard : userKeyboard,
                            resize_keyboard: true
                        }

                    })
                    break;
            }


        }

    }
    catch (err) {
        console.error("bookHandler error:", err);
        await bot.sendMessage(chatId, "⚠️ Buyurtma qabul qilishda xatolik yuz berdi");
    }

}

const showAllBooksHandler = async (chatId) => {
    try {
        // ⬇️ Eng eski buyurtma birinchi, eng yangi oxirida bo‘ladi
        const books = await BookModel.find()
            .populate('products.product', { title: 1, price: 1 })
            .sort({ createdAt: 1 });  // ⬅️ bu joyga e'tibor bering

        if (!books.length) {
            await bot.sendMessage(chatId, "📭 Hozircha hech qanday buyurtma yo‘q");
            return;
        }

        for (const book of books) {
            let productText = '';
            let total = 0;

            for (const item of book.products) {
                console.log(item);

                const sum = item.product?.price * item.count;
                total += sum;
                productText += `📌 <b>${item?.product?.title}</b>\n` +
                    `🧮 Soni: ${item.count} ta\n` +
                    `💵 Narxi: ${item?.product?.price} so'm\n` +
                    `📊 Jami: ${sum} so'm\n\n`;
            }

            const bookInfo =
                `📝 <b>Buyurtma ID:</b> ${book._id}\n` +
                `📍 <b>Manzil:</b> ${book.location}\n` +
                `📞 <b>Telefon:</b> ${book.phone}\n` +
                `🚚 <b>Yetkazish:</b> ${book.delivering}\n` +
                `💳 <b>To'lov turi:</b> ${book.payment_type}\n` +
                `📦 <b>Status:</b> ${book.status}\n` +
                `💰 <b>Umumiy summa:</b> ${total} so'm\n\n` +
                `📦 <b>Mahsulotlar:</b>\n${productText}`;

            await bot.sendMessage(chatId, bookInfo, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [{ text: "Qabul qilindi", callback_data: `book_receive-${book._id}` }],
                        [{ text: "Tayyorlanmoqda", callback_data: `book_preparing-${book._id}` }],
                        [{ text: "Yetkazilmoqda", callback_data: `book_delivering-${book._id}` }],
                    ]
                }
            });
        }

    } catch (err) {
        console.error("showAllBooksHandler error:", err);
        await bot.sendMessage(chatId, "⚠️ Buyurtmalarni ko‘rsatishda xatolik yuz berdi");
    }
};

const refreshShowAllBooksHandler = async (chatId, messageId, bookId) => {
    try {
        // ⬇️ Eng eski buyurtma birinchi, eng yangi oxirida bo‘ladi
        const book = await BookModel.findById(bookId)
            .populate('products.product', { title: 1, price: 1 })
            .sort({ createdAt: 1 });  // ⬅️ bu joyga e'tibor bering

        if (!book) {
            await bot.sendMessage(chatId, "📭 Hozircha hech qanday buyurtma yo‘q");
            return;
        }
        let total = 0;
        let productText = ''


        for (const item of book.products) {
            const sum = item.product.price * item.count;
            total += sum;
            productText += `📌 <b>${item.product.title}</b>\n` +
                `🧮 Soni: ${item.count} ta\n` +
                `💵 Narxi: ${item.product.price} so'm\n` +
                `📊 Jami: ${sum} so'm\n\n`;
        }

        const bookInfo =
            `📝 <b>Buyurtma ID:</b> ${book._id}\n` +
            `📍 <b>Manzil:</b> ${book.location}\n` +
            `📞 <b>Telefon:</b> ${book.phone}\n` +
            `🚚 <b>Yetkazish:</b> ${book.delivering}\n` +
            `💳 <b>To'lov turi:</b> ${book.payment_type}\n` +
            `📦 <b>Status:</b> ${book.status}\n` +
            `💰 <b>Umumiy summa:</b> ${total} so'm\n\n` +
            `📦 <b>Mahsulotlar:</b>\n${productText}`;

        await bot.editMessageText(bookInfo, {
            chat_id: chatId,
            message_id: messageId,
            parse_mode: 'HTML',
            reply_markup: {
                inline_keyboard: [
                    [{ text: `${book.status == 'book_receive' ? '📌' : ''} Qabul qilindi`, callback_data: `book_receive-${book._id}` }],
                    [{ text: `${book.status == 'book_preparing' ? '📌' : ''} Tayyorlanmoqda`, callback_data: `book_preparing-${book._id}` }],
                    [{ text: `${book.status == 'book_delivering' ? '📌' : ''} Yetkazilmoqda`, callback_data: `book_delivering-${book._id}` }],
                ]
            }
        });

    } catch (err) {
        console.error("refreshShowAllBooksHandler error:", err);
        await bot.sendMessage(chatId, "⚠️ Buyurtmalarni ko‘rsatishda xatolik yuz berdi");
    }
};

const refreshShowBooks = async (chatId, messageId, bookId) => {
    try {
        // ⬇️ Eng eski buyurtma birinchi, eng yangi oxirida bo‘ladi
        const book = await BookModel.findById(bookId)
            .populate('products.product', { title: 1, price: 1 })
            .sort({ createdAt: 1 });  // ⬅️ bu joyga e'tibor bering

        if (!book) {
            await bot.sendMessage(chatId, "📭 Hozircha hech qanday buyurtma yo‘q");
            return;
        }
        let total = 0;
        let productText = ''



        for (const item of book.products) {
            const sum = item.product.price * item.count;
            total += sum;
            productText += `📌 <b>${item.product.title}</b>\n` +
                `🧮 Soni: ${item.count} ta\n` +
                `💵 Narxi: ${item.product.price} so'm\n` +
                `📊 Jami: ${sum} so'm\n\n`;
        }

        const bookInfo =
            `📝 <b>Buyurtma ID:</b> ${book._id}\n` +
            `📍 <b>Manzil:</b> ${book.location}\n` +
            `📞 <b>Telefon:</b> ${book.phone}\n` +
            `🚚 <b>Yetkazish:</b> ${book.delivering}\n` +
            `💳 <b>To'lov turi:</b> ${book.payment_type}\n` +
            `📦 <b>Status:</b> ${book.status}\n` +
            `💰 <b>Umumiy summa:</b> ${total} so'm\n\n` +
            `📦 <b>Mahsulotlar:</b>\n${productText}`;

        await bot.editMessageText(bookInfo, {
            chat_id: chatId,
            message_id: messageId,
            parse_mode: 'HTML',
            reply_markup: {
                inline_keyboard: [
                    [{ text: `${book.status == 'book_here' ? '📌' : ''} Yetkazildi`, callback_data: `book_here-${book._id}` }]
                ]
            }
        });

    } catch (err) {
        console.error("refreshShowBooks error:", err);
        await bot.sendMessage(chatId, "⚠️ Buyurtmalarni ko‘rsatishda xatolik yuz berdi");
    }
};

const showBooks = async (chatId) => {
    try {
        // ⬇️ Eng eski buyurtma birinchi, eng yangi oxirida bo‘ladi
        const books = await BookModel.find({ chatId })
            .populate('products.product', { title: 1, price: 1 })
            .sort({ createdAt: 1 });  // ⬅️ bu joyga e'tibor bering

        if (!books.length) {
            await bot.sendMessage(chatId, "📭 Hozircha hech qanday buyurtma yo‘q");
            return;
        }

        for (const book of books) {
            let productText = '';
            let total = 0;

            for (const item of book.products) {
                const sum = item.product.price * item.count;
                total += sum;
                productText += `📌 <b>${item.product.title}</b>\n` +
                    `🧮 Soni: ${item.count} ta\n` +
                    `💵 Narxi: ${item.product.price} so'm\n` +
                    `📊 Jami: ${sum} so'm\n\n`;
            }

            const bookInfo =
                `📝 <b>Buyurtma ID:</b> ${book._id}\n` +
                `📍 <b>Manzil:</b> ${book.location}\n` +
                `📞 <b>Telefon:</b> ${book.phone}\n` +
                `🚚 <b>Yetkazish:</b> ${book.delivering}\n` +
                `💳 <b>To'lov turi:</b> ${book.payment_type}\n` +
                `📦 <b>Status:</b> ${book.status}\n` +
                `💰 <b>Umumiy summa:</b> ${total} so'm\n\n` +
                `📦 <b>Mahsulotlar:</b>\n${productText}`;

            await bot.sendMessage(chatId, bookInfo, {
                parse_mode: 'HTML',
                reply_markup: {
                    inline_keyboard: [
                        [{ text: "Yetkazildi", callback_data: `book_here-${book._id}` }]
                    ]
                }
            });
        }



    } catch (err) {
        console.error("showBooks error:", err);
        await bot.sendMessage(chatId, "⚠️ Buyurtmalarni ko‘rsatishda xatolik yuz berdi");
    }
};

module.exports = { bookHandler, showBooks, showAllBooksHandler, refreshShowAllBooksHandler, refreshShowBooks }