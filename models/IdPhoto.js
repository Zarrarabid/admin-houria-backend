const mongoose = require('mongoose');

module.exports = mongoose.model('IdPhoto', new mongoose.Schema({
  _id: String,
  data: Buffer,
  contentType: String,
}));