'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const groups = require('../data/groups.json');
    groups.forEach((el) => {
      delete el.id;
      el.updatedAt = el.createdAt = new Date();
    });

    await queryInterface.bulkInsert('Groups', groups, {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Groups', null, { truncate: true, cascade: true, restartIdentity: true });
  }
};
