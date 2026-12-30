'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const memberships = require('../data/memberships.json');
    memberships.forEach((el) => {
      delete el.id;
      el.updatedAt = el.createdAt = new Date();
    });

    await queryInterface.bulkInsert('Memberships', memberships, {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Memberships', null, { truncate: true, cascade: true, restartIdentity: true });
  }
};
