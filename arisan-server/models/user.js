'use strict';
const {
  Model
} = require('sequelize');
const { hash } = require('../helpers/bcrypt');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Group, { foreignKey: 'adminId', as: 'ownedGroups' });
      User.belongsToMany(models.Group, { through: models.Membership, foreignKey: 'userId', otherKey: 'groupId', as: 'joinedGroups' });
      User.hasMany(models.Payment, { foreignKey: 'userId', as: 'payments' });
    }
  }
  User.init({
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Name is required' },
        notEmpty: { msg: 'Name is required' }
      }
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: { msg: 'Email already taken' },
      validate: {
        notNull: { msg: 'Email is required' },
        notEmpty: { msg: 'Email is required' },
        isEmail: { msg: 'Invalid email format' }
      }
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Password is required' },
        notEmpty: { msg: 'Password is required' },
        len: {
          args: [8, 72],
          msg: 'Password must be 8 to 72 characters'
        }
      }
    },
    phoneNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Phone number is required' },
        notEmpty: { msg: 'Phone number is required' },
        is: {
          args: /^\+?[0-9]{9,15}$/,
          msg: 'Invalid phone number format'
        }
      }
    }
  }, {
    sequelize,
    modelName: 'User',
  });

  User.beforeCreate((user) => {
    // Budi@mail.com dan budi@mail.com dianggap email yang sama
    user.email = user.email.toLowerCase();
    user.password = hash(user.password);
  });

  return User;
};
