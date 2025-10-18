const CategoryModel = require("../../model/Category.model");
const UserModel = require("../../model/User.model");
const { bot } = require("../bot");

module.exports = async (chatId) => {
    const user = await UserModel.findOne({chatId});
  
    let categories = await CategoryModel.find();
        categories = categories.map(category => [{text: category.tite, callback_data: `category_${category._id}`}])
    bot.sendMessage(chatId, "Kategoriyalar ro'yixati", {
        reply_markup: {
            remove_keyboard: true,
            inline_keyboard: [
               !categories.length ? [ {text: 'Hali kategoriyalar mavjud emas', callback_data: 'noop'} ] : [],
               ...categories,
                user.admin ? [
                    {
                        text: "Yangi kategoriya qo'shish",
                        callback_data: 'add_category'
                    }
                ] : []
            ]
        }
    })


}