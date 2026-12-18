const College = require("../models/College");
const defaultColleges = require("../data/defaultColleges.json");

async function seedDefaultColleges() {
  const collectionExists = await College.db.db
    .listCollections({ name: "institutes" }, { nameOnly: true })
    .hasNext();

  await College.init();

  if (collectionExists) {
    await College.deleteMany({ isActive: false });
    return;
  }

  await College.insertMany(defaultColleges.map((name) => ({ name, isDefault: true })));
}

module.exports = seedDefaultColleges;
