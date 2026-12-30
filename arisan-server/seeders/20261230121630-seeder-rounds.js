'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rounds = require('../data/rounds.json');
    rounds.forEach((el) => {
      delete el.id;
      el.updatedAt = el.createdAt = new Date();
    });

    await queryInterface.bulkInsert('Rounds', rounds, {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Rounds', null, { truncate: true, cascade: true, restartIdentity: true });
  }
};
