const { Schema, Types, model } = require("mongoose");

const Book = new Schema({
    chatId: Number,
    total_price: Number,
    products: [
        {
            product: {
                type: Types.ObjectId,
                ref: "products"
            },
            count: Number
        }
    ],
    location: String,
    payment_type: String,
    status: { type: String, default: 'kutilmoqda'},
    phone: String,
    delivering: String,
}, {
    versionKey: false,
    timestamps: true
});

module.exports = model("books", Book);