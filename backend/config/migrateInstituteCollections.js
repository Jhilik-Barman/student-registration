const mongoose = require("mongoose");

async function collectionExists(name) {
  return mongoose.connection.db
    .listCollections({ name }, { nameOnly: true })
    .hasNext();
}

async function migrateCollection(oldName, newName, uniqueField) {
  const db = mongoose.connection.db;
  if (!(await collectionExists(oldName))) return;

  if (!(await collectionExists(newName))) {
    await db.collection(oldName).rename(newName);
    console.log(`MongoDB collection renamed: ${oldName} -> ${newName}`);
    return;
  }

  const oldCollection = db.collection(oldName);
  const newCollection = db.collection(newName);
  const cursor = oldCollection.find({});

  for await (const document of cursor) {
    if (await newCollection.findOne({ _id: document._id })) continue;

    if (uniqueField && document[uniqueField] !== undefined) {
      const duplicate = await newCollection.findOne({
        [uniqueField]: document[uniqueField],
      }, uniqueField === "name" ? { collation: { locale: "en", strength: 2 } } : {});
      if (duplicate) continue;
    }

    await newCollection.insertOne(document);
  }

  await oldCollection.drop();
  console.log(`MongoDB collection merged: ${oldName} -> ${newName}`);
}

async function migrateInstituteCollections() {
  await migrateCollection("colleges", "institutes", "name");
}

module.exports = migrateInstituteCollections;
