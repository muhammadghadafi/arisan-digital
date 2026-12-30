'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const payments = require('../data/payments.json');
    payments.forEach((el) => {
      delete el.id;
      el.updatedAt = el.createdAt = new Date();
    });

    await queryInterface.bulkInsert('Payments', payments, {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Payments', null, { truncate: true, cascade: true, restartIdentity: true });
  }
};
