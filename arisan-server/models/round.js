'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Round extends Model {
    static associate(models) {
      Round.belongsTo(models.Group, { foreignKey: 'groupId', as: 'group' });
      Round.belongsTo(models.User, { foreignKey: 'winnerId', as: 'winner' });
      Round.hasMany(models.Payment, { foreignKey: 'roundId', as: 'payments' });
    }
  }
  Round.init({
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    roundNumber: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    dueDate: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    winnerId: DataTypes.INTEGER,
    drawnAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'Round',
  });
  return Round;
};
