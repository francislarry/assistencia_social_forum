CREATE TABLE `contratos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`processoSei` varchar(128),
	`empresa` text,
	`objetoEspecifico` varchar(256),
	`objetoDetalhado` text,
	`tipoObjeto` varchar(128),
	`instrumento` text,
	`modalidade` text,
	`contratoOuAta` varchar(32),
	`inicioContrato` timestamp,
	`terminoVigencia` timestamp,
	`valor` double,
	`dotacao` text,
	`ano` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contratos_id` PRIMARY KEY(`id`)
);
